// Único remetente autorizado a controlar o site pelo WhatsApp oficial.
export const CASA_COMMAND_OWNER_PHONE = "5554993217227";
export const CASA_WHATSAPP_OWNER_USER_ID = "34944370-8853-4c1b-866b-8c80b4e59829";
export const CASA_WHATSAPP_PRIVATE_TEST = "Teste privado do WhatsApp da Casa. Nenhuma contribuição foi criada e este aviso foi enviado somente para você.";
// A Meta informou este wa_id para uma mensagem real enviada pelo número acima.
const CASA_COMMAND_OWNER_WA_ID = "555493217227";

export function isCasaCommandOwnerPhone(phone: string) {
  const digits = String(phone).replace(/\D/g, "");
  return digits === CASA_COMMAND_OWNER_PHONE ||
    digits === CASA_COMMAND_OWNER_PHONE.slice(2) ||
    digits === CASA_COMMAND_OWNER_WA_ID;
}

// O identificador vem do webhook assinado pela Meta, não de texto enviado pelo usuário.
export function isMetaBusinessPhoneNumberId(value: unknown): value is string {
  return typeof value === "string" && /^\d{10,20}$/.test(value);
}
