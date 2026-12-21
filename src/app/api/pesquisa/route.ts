import { parseFeedback } from "@/lib/casa-feedback";
import { getSupabaseServiceClient } from "@/lib/supabase/service";

const MAX_BYTES = 24_000;
const OFFICIAL_ORIGINS = new Set(["https://www.casaforteerechim.app.br", "https://casaforteerechim.app.br"]);
function reply(status: number, message: string) {
  return Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode()) as unknown;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;
  const sameLocal = process.env.NODE_ENV === "development" && origin === requestOrigin;
  if ((!origin || !OFFICIAL_ORIGINS.has(origin)) && !sameLocal) return reply(403, "Abra a pesquisa no site da Casa para responder.");
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply(415, "Formato de envio inválido.");

  const input = await readBody(request);
  if (input && typeof input === "object" && "website" in input && input.website) return reply(201, "Resposta recebida.");
  const response = parseFeedback(input);
  if (!response) return reply(400, "Confira seus dados, responda pelo menos uma pergunta e aceite o uso das respostas.");
  try {
    // Retrying the same form does not create a new response or overwrite the original.
    const { error } = await getSupabaseServiceClient().from("casa_feedback_responses")
      .upsert(response, { onConflict: "id", ignoreDuplicates: true });
    if (!error) return reply(201, "Resposta recebida.");
    console.error("Pesquisa: não foi possível salvar", error.code);
  } catch {
    console.error("Pesquisa: serviço de gravação indisponível");
  }
  return reply(503, "Não conseguimos enviar agora. Suas respostas continuam nesta tela. Tente novamente.");
}
