import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseServiceClient } from "@/lib/supabase/service";
import { sendWhatsappBroadcast, type WhatsappBroadcastResult } from "@/lib/whatsapp-broadcast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PATH = "/api/admin/aviso-cantata-20-dez";
const ORIGIN = "https://www.casaforteerechim.app.br";
const NOTICE = "b13c9b27-e534-43d2-970f-ea2790c2f0d3";
const OWNER = "34944370-8853-4c1b-866b-8c80b4e59829";
const CAMPAIGN = `announcement_${NOTICE}`;
const MESSAGE = "Hoje, às 19h, vamos celebrar o nascimento de Jesus na Casa com a nossa Cantata de Natal e uma apresentação especial do coral! Convide três pessoas e venha celebrar com a gente. Vai ser uma noite poderosa e uma bênção! 🙌";
const CLOSES_AT = Date.parse("2026-12-20T19:00:00-03:00");
const BATCH_SIZE = 50;
const HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
};

async function access() {
  const auth = await getSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (user?.id !== OWNER) return null;
  const { data: profile } = await auth.from("member_profiles").select("is_admin").eq("user_id", user.id).maybeSingle();
  if (!profile?.is_admin) return null;
  const db = getSupabaseServiceClient();
  const { data: notice, error } = await db.from("family_announcements")
    .select("id").eq("id", NOTICE).eq("created_by", user.id).eq("body", MESSAGE).maybeSingle();
  if (error || !notice) return null;
  return db;
}

function denied() {
  return new Response("Não autorizado", { status: 403, headers: HEADERS });
}

async function report(db: NonNullable<Awaited<ReturnType<typeof access>>>, lastBatch?: WhatsappBroadcastResult, failed = false) {
  const { data, error } = await db.from("whatsapp_messages").select("status,wa_message_id")
    .eq("raw_payload->>campaign", CAMPAIGN).eq("direction", "outbound");
  if (error) return new Response("Não foi possível verificar os registros.", { status: 503, headers: HEADERS });
  const records = data ?? [];
  const counts = {
    accepted: records.filter((row) => row.wa_message_id?.startsWith("wamid.")).length,
    delivered: records.filter((row) => row.status === "delivered" || row.status === "read").length,
    failed: records.filter((row) => row.status === "failed").length,
    reserved: records.filter((row) => row.status === "sent" && !row.wa_message_id?.startsWith("wamid.")).length,
  };
  const done = lastBatch && lastBatch.recipients <= lastBatch.accepted + lastBatch.rejected + lastBatch.skipped;
  const canSend = Date.now() < CLOSES_AT && !done && !failed;
  return new Response(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Cantata de Natal — WhatsApp</title><h1>Cantata de Natal — WhatsApp</h1><p>Somente WhatsApp. O aviso do app não será republicado.</p><p>${MESSAGE}</p>${canSend ? `<form action="${PATH}" method="post"><button name="action" value="send">Enviar próximo lote de até ${BATCH_SIZE} contatos</button></form>` : ""}${failed ? "<p>Não foi possível concluir o lote. Confira os registros antes de tentar de novo.</p>" : ""}<p>Último lote: ${lastBatch ? JSON.stringify(lastBatch) : "nenhum nesta página"}</p><p>Estado acumulado: ${JSON.stringify(counts)}</p></html>`,
    { status: failed ? 502 : 200, headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8" } },
  );
}

export async function GET() {
  const db = await access();
  return db ? report(db) : denied();
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== ORIGIN || new URL(request.url).origin !== ORIGIN) return denied();
  if (Date.now() >= CLOSES_AT) return new Response("Campanha encerrada", { status: 410, headers: HEADERS });
  const db = await access();
  if (!db) return denied();
  if ((await request.formData()).get("action") !== "send") return new Response("Ação inválida", { status: 400, headers: HEADERS });
  try {
    const result = await sendWhatsappBroadcast(MESSAGE, CAMPAIGN, "approved-members", undefined, BATCH_SIZE);
    return await report(db, result);
  } catch (error) {
    console.error("cantata_whatsapp_batch_failed", { detail: error instanceof Error ? error.message : "unknown" });
    return await report(db, undefined, true);
  }
}
