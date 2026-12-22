import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { CONSENT_VERSION, FASTING, feedbackResponsesHref, getFeedbackFilter, normalizeFeedbackPhone, parseFeedback, RATINGS, STARS } from "../src/lib/casa-feedback.ts";

function valid() {
  return {
    id: "eb95e69c-14dd-43b3-aacf-21c68d9d0076", version: CONSENT_VERSION,
    name: " Pessoa de Teste ", phone: "+55 (54) 99999-0000", relationship: "visitante",
    consent: true, contactAllowed: false,
    answers: {
      ratings: { fe: null, louvor: 5, recepcao: 1 }, ministries: ["louvor", "casa_kids"],
      channels: ["instagram", "app"], homeGroup: "sim", text: { temas: "  Um tema de exemplo  " },
    },
  };
}

test("visitor can answer without a user ID, skip faith, and opt out of contact", () => {
  const parsed = parseFeedback(valid());
  assert.equal(parsed.phone, "54999990000");
  assert.equal(parsed.respondent_name, "Pessoa de Teste");
  assert.equal(parsed.contact_allowed, false);
  assert.equal(parsed.answers.ratings.fe, null);
  assert.equal(parsed.answers.fasting, null);
  assert.equal(parsed.answers.text.temas, "Um tema de exemplo");
});

test("Brazilian cellular formats normalize; invalid lengths and landlines are rejected", () => {
  for (const input of ["54999990000", "(54) 99999-0000", "+55 (54) 99999-0000"]) {
    assert.equal(normalizeFeedbackPhone(input), "54999990000");
  }
  for (const input of ["5499980000", "54199990000", "abc54999990000", "00000000000"]) {
    assert.equal(normalizeFeedbackPhone(input), "");
  }
});

test("consent, known fields and valid rating bounds are enforced server-side", () => {
  for (const payload of [
    { ...valid(), consent: false },
    { ...valid(), version: "obsolete" },
    { ...valid(), relationship: "admin" },
    { ...valid(), contactAllowed: "false" },
    { ...valid(), answers: { ...valid().answers, ratings: { fe: 6 } } },
    { ...valid(), answers: { ...valid().answers, ratings: { fe: 0 } } },
    { ...valid(), answers: { ...valid().answers, ratings: { outra: 4 } } },
    { ...valid(), answers: { ...valid().answers, channels: ["email_pessoal"] } },
    { ...valid(), answers: { ...valid().answers, ministries: ["louvor", "louvor"] } },
    { ...valid(), answers: { ...valid().answers, text: { temas: "x".repeat(901) } } },
    { ...valid(), answers: { ...valid().answers, text: { temas: "Nulo\u0000" } } },
    { ...valid(), answers: { ratings: { fe: null }, channels: [], ministries: [], homeGroup: "", text: {} } },
  ]) {
    assert.equal(parseFeedback(payload), null);
  }
});

test("all rating questions accept five levels or can be skipped", () => {
  for (const { key } of RATINGS) {
    for (const value of [1, 2, 3, 4, 5, null]) {
      assert.notEqual(parseFeedback({ ...valid(), answers: { ...valid().answers, ratings: { [key]: value } } }), null);
    }
  }
});

test("the five star labels match the requested scale", () => {
  assert.deepEqual(STARS, ["Muito ruim", "Ruim", "Regular", "Bom", "Ótimo"]);
});

test("drill-down applies the exact matching option and keeps the filter on later pages", () => {
  const filtered = getFeedbackFilter("oracao", "5");
  assert.equal(filtered.label, "5 de 5 · Ótimo");
  assert.deepEqual(filtered.match, { column: "answers", value: { ratings: { oracao: 5 } } });
  assert.deepEqual(getFeedbackFilter("relationship", "membro").match, { column: "relationship", value: "membro" });
  assert.deepEqual(getFeedbackFilter("fasting", "as_vezes").match, { column: "answers", value: { fasting: "as_vezes" } });
  assert.deepEqual(getFeedbackFilter("homeGroup", "talvez").match, { column: "answers", value: { homeGroup: "talvez" } });
  assert.deepEqual(getFeedbackFilter("channels", "app").match, { column: "answers", value: { channels: ["app"] } });
  assert.deepEqual(getFeedbackFilter("ministries", "louvor").match, { column: "answers", value: { ministries: ["louvor"] } });
  assert.equal(feedbackResponsesHref(filtered, 2), "/admin/pesquisa?aba=respostas&campo=oracao&opcao=5&pagina=2");
  assert.equal(feedbackResponsesHref(), "/admin/pesquisa?aba=respostas");
});

test("unknown survey filters and ambiguous parameters are rejected", () => {
  for (const [field, option] of [
    ["phone", "54999990000"], ["oracao", "05"], ["oracao", "6"], ["oracao", ["5", "4"]],
    [["oracao", "fe"], "5"], ["channels", "membro"], ["relationship", "admin"], ["toString", "5"],
  ]) {
    assert.equal(getFeedbackFilter(field, option), null);
  }
});

test("prayer, fasting, and Bible reading use the same stored answers as older questions", () => {
  const answers = { ratings: { oracao: 5, leitura: 3 }, fasting: "as_vezes", ministries: [], channels: [], homeGroup: "", text: {} };
  assert.deepEqual(parseFeedback({ ...valid(), answers }).answers, answers);
  for (const fasting of Object.keys(FASTING)) {
    const response = parseFeedback({ ...valid(), answers: { ...answers, ratings: {}, fasting } });
    assert.equal(response.answers.fasting, fasting);
  }
  assert.equal(parseFeedback({ ...valid(), answers: { ...answers, fasting: null } }).answers.fasting, null);
  assert.equal(parseFeedback({ ...valid(), answers: { ...answers, fasting: "unknown" } }), null);
  assert.equal(parseFeedback({ ...valid(), answers: { ...answers, fasting: 5 } }), null);
  assert.equal(parseFeedback({ ...valid(), answers: { ...answers, ratings: {}, fasting: null } }), null);
});

test("the migration does not make sensitive responses accessible to app roles", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261221211132_casa_feedback.sql", import.meta.url), "utf8");
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /revoke all .* from public, anon, authenticated, service_role/i);
  assert.match(sql, /grant select, insert .* to service_role/i);
  assert.doesNotMatch(sql, /grant .* to (anon|authenticated|public)/i);
});
