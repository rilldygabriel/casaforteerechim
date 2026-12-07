export type WhatsappDelivery = {
  id?: string;
  status?: string;
  errors?: Array<{
    code?: number;
    title?: string;
    message?: string;
    error_data?: { details?: string };
  }>;
};

export function getWhatsappDeliveryOutcome(delivery: WhatsappDelivery) {
  const status = delivery.status;
  if (status !== "sent" && status !== "delivered" && status !== "read" && status !== "failed") return null;
  const error = status === "failed" ? delivery.errors?.[0] : undefined;
  const errorCode = Number.isSafeInteger(error?.code) ? error?.code : undefined;
  const detail = [error?.title, error?.message, error?.error_data?.details]
    .filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
    .map((value) => value.replace(/\s+/g, " ").trim());
  const errorMessage = status === "failed"
    ? [errorCode && `Meta ${errorCode}`, ...new Set(detail)].filter(Boolean).join(" · ").slice(0, 500)
      || "A Meta informou falha de entrega sem enviar o motivo."
    : null;
  // A Meta pode repetir ou entregar fora de ordem as confirmações.
  const priorStatuses = {
    sent: ["sent"],
    failed: ["sent", "failed"],
    delivered: ["sent", "failed", "delivered"],
    read: ["sent", "failed", "delivered", "read"],
  }[status];
  return { status, errorCode, errorMessage, priorStatuses };
}
