import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeWhatsappTemplateParameter } from "../src/lib/whatsapp.ts";
import { getWhatsappDeliveryOutcome } from "../src/lib/whatsapp-delivery.ts";

test("normaliza parâmetros de modelo recusados pela Meta", () => {
  assert.equal(
    sanitizeWhatsappTemplateParameter("Nova contribuição\n\nValor:\t R$ 10,00     Pix"),
    "Nova contribuição Valor: R$ 10,00 Pix",
  );
});

test("limita o parâmetro ao tamanho aceito pelo modelo", () => {
  assert.equal(sanitizeWhatsappTemplateParameter("a".repeat(950)).length, 900);
});

test("captura código e detalhe da falha de entrega após a aceitação", () => {
  const result = getWhatsappDeliveryOutcome({
    status: "failed",
    errors: [{ code: 131042, title: "Billing failure", error_data: { details: "Payment method restricted" } }],
  });
  assert.equal(result.status, "failed");
  assert.equal(result.errorCode, 131042);
  assert.match(result.errorMessage, /131042.*Payment method restricted/);
  assert.deepEqual(result.priorStatuses, ["sent", "failed"]);
});

test("distingue confirmação de entrega, falha sem motivo e status desconhecido", () => {
  assert.deepEqual(getWhatsappDeliveryOutcome({ status: "delivered" }), {
    status: "delivered", errorCode: undefined, errorMessage: null, priorStatuses: ["sent", "failed", "delivered"],
  });
  assert.match(getWhatsappDeliveryOutcome({ status: "failed" }).errorMessage, /sem enviar o motivo/);
  assert.equal(getWhatsappDeliveryOutcome({ status: "pending" }), null);
});
