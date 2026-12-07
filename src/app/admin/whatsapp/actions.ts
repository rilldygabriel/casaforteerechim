"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseServiceClient } from "@/lib/supabase/service";
import { sendWhatsappNotification } from "@/lib/whatsapp";
import { CASA_WHATSAPP_OWNER_USER_ID, CASA_WHATSAPP_PRIVATE_TEST, isCasaCommandOwnerPhone } from "@/lib/whatsapp-command-auth";

async function authorizedAdmin() {
  const client = await getSupabaseServerClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return false;
  const { data } = await client.from("member_profiles").select("is_admin").eq("user_id", user.id).maybeSingle();
  return data?.is_admin === true;
}

export async function sendWhatsAppReply(formData: FormData) {
  if (!(await authorizedAdmin())) throw new Error("Acesso não autorizado");
  const conversationId = Number(formData.get("conversationId"));
  const text = String(formData.get("message") ?? "").trim().slice(0, 4000);
  if (!Number.isSafeInteger(conversationId) || !text) return;
  const supabase = getSupabaseServiceClient();
  const { data: conversation } = await supabase.from("whatsapp_conversations").select("id,phone").eq("id", conversationId).single();
  if (!conversation) return;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "1188719124331063";
  if (!token) throw new Error("WhatsApp não configurado");
  const response = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_API_VERSION || "v23.0"}/${phoneNumberId}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: conversation.phone, type: "text", text: { body: text } }),
  });
  const result = await response.json();
  if (!response.ok || !result.messages?.[0]?.id) throw new Error("Não foi possível enviar a mensagem");
  await supabase.from("whatsapp_messages").insert({ conversation_id: conversation.id, wa_message_id: result.messages[0].id, direction: "outbound", message_type: "text", body: text, status: "sent" });
  await supabase.from("whatsapp_conversations").update({ last_message_at: new Date().toISOString(), last_message_preview: text, unread_count: 0, updated_at: new Date().toISOString() }).eq("id", conversation.id);
  revalidatePath("/admin/whatsapp");
}

export async function sendPrivateWhatsAppTest(formData: FormData) {
  const client = await getSupabaseServerClient();
  const { data: { user } } = await client.auth.getUser();
  if (user?.id !== CASA_WHATSAPP_OWNER_USER_ID) throw new Error("Acesso não autorizado");
  const { data: profile } = await client.from("member_profiles")
    .select("phone,is_admin,approval_status").eq("user_id", user.id).maybeSingle();
  if (profile?.is_admin !== true || profile.approval_status !== "approved" || !isCasaCommandOwnerPhone(profile.phone)) {
    throw new Error("Acesso não autorizado");
  }
  const conversationId = Number(formData.get("conversationId"));
  if (!Number.isSafeInteger(conversationId) || conversationId < 1) throw new Error("Conversa inválida");
  const service = getSupabaseServiceClient();
  const { data: conversation } = await service.from("whatsapp_conversations")
    .select("phone").eq("id", conversationId).maybeSingle();
  if (!conversation || !isCasaCommandOwnerPhone(conversation.phone)) throw new Error("Conversa inválida");

  const url = `/admin/whatsapp?conversa=${conversationId}`;
  const result = await sendWhatsappNotification(profile.phone, CASA_WHATSAPP_PRIVATE_TEST);
  if (!result.ok) {
    const errorCode = result.error.match(/"code":\s*(\d+)/)?.[1];
    console.warn("whatsapp_private_test_not_accepted", { errorCode });
    redirect(`${url}&teste=recusado`);
  }
  const { error } = await service.from("whatsapp_messages").insert({
    conversation_id: conversationId, wa_message_id: result.messageId, direction: "outbound",
    message_type: "template", body: CASA_WHATSAPP_PRIVATE_TEST, status: "sent", sent_at: new Date().toISOString(),
  });
  if (error) console.error("whatsapp_private_test_record_failed", { messageId: result.messageId });
  console.info("whatsapp_private_test_accepted", { messageId: result.messageId });
  revalidatePath("/admin/whatsapp");
  redirect(`${url}&teste=aceito`);
}
