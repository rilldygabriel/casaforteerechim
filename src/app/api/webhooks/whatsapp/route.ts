import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { getSupabaseServiceClient } from "@/lib/supabase/service";
import { handleCasaCommand, isAuthorizedCasaCommandSender, processQueuedCasaCommands } from "@/lib/whatsapp-admin-commands";
import { processQueuedCasaBotMessages } from "@/lib/whatsapp-conversation-bot";
import { isExplicitCasaCommand } from "@/lib/whatsapp-command-parser";
import { getWhatsappDeliveryOutcome, type WhatsappDelivery } from "@/lib/whatsapp-delivery";

export const runtime = "nodejs";

type WhatsappIncomingMessage = {
  from?: string | number;
  id?: string;
  timestamp?: string | number;
  type?: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: { button_reply?: { title?: string } };
  image?: { id?: string; caption?: string };
  audio?: { id?: string };
  document?: { id?: string };
};

export function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const configuredToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();
  const receivedToken = search.get("hub.verify_token")?.trim();
  const valid = search.get("hub.mode") === "subscribe" &&
    Boolean(configuredToken) && receivedToken === configuredToken;
  console.info("whatsapp_webhook_verification", {
    valid,
    mode: search.get("hub.mode"),
    tokenConfigured: Boolean(configuredToken),
    challengePresent: search.has("hub.challenge"),
  });
  return valid
    ? new NextResponse(search.get("hub.challenge") ?? "", { status: 200 })
    : new NextResponse("Verificação recusada", { status: 403 });
}

function validSignature(raw: string, signature: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret || !signature?.startsWith("sha256=")) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
  return expected.length === signature.length && timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  if (!validSignature(raw, signature)) {
    console.warn("whatsapp_webhook_invalid_signature", {
      secretConfigured: Boolean(process.env.WHATSAPP_APP_SECRET?.trim()),
      signaturePresent: Boolean(signature),
      payloadBytes: Buffer.byteLength(raw),
    });
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  let payload: { entry?: Array<{ changes?: Array<{ value?: Record<string, unknown> }> }> };
  try {
    payload = JSON.parse(raw);
  } catch (error) {
    console.warn("whatsapp_webhook_invalid_json", { error: String(error) });
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();
  let receivedMessages = 0;
  let savedMessages = 0;
  let deliveryUpdates = 0;
  let processingFailed = false;

  for (const entry of payload.entry ?? []) for (const change of entry.changes ?? []) {
    const value = (change.value ?? {}) as {
      metadata?: { phone_number_id?: string };
      contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
      messages?: WhatsappIncomingMessage[];
      statuses?: WhatsappDelivery[];
    };
    const names = new Map((value.contacts ?? []).map((contact: { wa_id?: string; profile?: { name?: string } }) => [contact.wa_id, contact.profile?.name]));
    for (const message of value.messages ?? []) {
      receivedMessages += 1;
      const phone = String(message.from ?? "").replace(/\D/g, "");
      if (!phone || !message.id) continue;
      const body = message.text?.body ?? message.image?.caption ?? message.button?.text ?? message.interactive?.button_reply?.title ?? `[${message.type ?? "mensagem"}]`;
      const { data: conversation, error } = await supabase.from("whatsapp_conversations").upsert({
        phone, contact_name: names.get(phone) ?? null, last_message_at: new Date(Number(message.timestamp) * 1000).toISOString(),
        last_message_preview: String(body).slice(0, 240), updated_at: new Date().toISOString(),
      }, { onConflict: "phone" }).select("id,unread_count").single();
      if (error || !conversation) {
        processingFailed = true;
        console.error("whatsapp_webhook_conversation_failed", {
          messageId: message.id,
          error: error?.message ?? "Conversa não retornada",
        });
        continue;
      }
      const isBotCandidate = message.type === "text" || message.type === "audio" || message.type === "image";
      const authorized = isBotCandidate && await isAuthorizedCasaCommandSender(phone, value.metadata?.phone_number_id);
      const isScriptedCommand = message.type === "text" && isExplicitCasaCommand(String(body));
      const botQueued = authorized && !isScriptedCommand;
      const { error: insertError } = await supabase.from("whatsapp_messages").insert({
        conversation_id: conversation.id, wa_message_id: message.id, direction: "inbound",
        message_type: message.type ?? "text", body, media_id: message.image?.id ?? message.audio?.id ?? message.document?.id ?? null,
        status: "received", sent_at: new Date(Number(message.timestamp) * 1000).toISOString(),
        raw_payload: botQueued ? { ...message, casa_bot: { state: "queued", businessPhoneNumberId: value.metadata?.phone_number_id } } : message,
      });
      if (!insertError) {
        savedMessages += 1;
        const { error: unreadError } = await supabase.from("whatsapp_conversations").update({ unread_count: conversation.unread_count + 1 }).eq("id", conversation.id);
        if (unreadError) {
          processingFailed = true;
          console.error("whatsapp_webhook_unread_count_failed", { messageId: message.id, error: unreadError.message });
        }
        if (isScriptedCommand) {
          console.info("casa_command_authorization", {
            messageId: message.id,
            authorized,
            businessPhoneMetadataPresent: Boolean(value.metadata?.phone_number_id),
          });
          if (authorized) {
            try {
              if (await handleCasaCommand({ phone, conversationId: conversation.id, incomingMessageId: message.id,
                businessPhoneNumberId: String(value.metadata?.phone_number_id ?? ""), body: String(body) })) {
                after(async () => { try { await processQueuedCasaCommands(); } catch (commandError) {
                  console.error("casa_command_background_failed", commandError instanceof Error ? commandError.message : "unknown");
                } });
              }
            } catch (commandError) {
              console.error("casa_command_intake_failed", { messageId: message.id, error: commandError instanceof Error ? commandError.message : "unknown" });
            }
          }
        } else if (botQueued) {
          after(async () => {
            try { await processQueuedCasaBotMessages(1); }
            catch (botError) { console.error("casa_bot_background_failed", botError instanceof Error ? botError.message : "unknown"); }
          });
        }
      } else if (insertError.code !== "23505") {
        processingFailed = true;
        console.error("whatsapp_webhook_message_failed", { messageId: message.id, error: insertError.message });
      }
    }
    for (const delivery of value.statuses ?? []) {
      if (!delivery.id) continue;
      const outcome = getWhatsappDeliveryOutcome(delivery);
      if (!outcome) continue;
      const { status, errorMessage, errorCode, priorStatuses } = outcome;
      const { data: updated, error } = await supabase.from("whatsapp_messages")
        .update({ status, error_message: errorMessage })
        .eq("wa_message_id", delivery.id)
        .eq("direction", "outbound")
        .in("status", priorStatuses)
        .select("id");
      if (error) {
        processingFailed = true;
        console.error("whatsapp_webhook_delivery_failed", { messageId: delivery.id, error: error.message });
      } else if (!updated?.length) {
        if (status === "failed") {
          const { data: contribution, error: contributionError } = await supabase.from("mercado_pago_payments")
            .update({ whatsapp_notification_status: "failed", whatsapp_notification_error: errorMessage })
            .eq("whatsapp_notification_message_id", delivery.id)
            .eq("payment_provider", "mercado_pago")
            .neq("purpose", "event")
            .eq("whatsapp_notification_status", "sent")
            .select("id");
          if (contributionError) {
            processingFailed = true;
            console.error("whatsapp_contribution_delivery_record_failed", { errorCode });
          } else if (contribution?.length) {
            deliveryUpdates += contribution.length;
            console.warn("whatsapp_contribution_not_delivered", { errorCode });
            continue;
          }
        }
        console.info("whatsapp_webhook_delivery_unmatched", {
          messageId: delivery.id,
          status,
          errorCode,
        });
      } else {
        deliveryUpdates += updated.length;
        if (status === "failed") console.warn("whatsapp_message_not_delivered", { messageId: delivery.id, errorCode });
      }
    }
  }

  console.info("whatsapp_webhook_processed", { receivedMessages, savedMessages, deliveryUpdates, processingFailed });
  if (processingFailed) {
    return NextResponse.json({ error: "Falha ao persistir o webhook" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
