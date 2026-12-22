export const CONSENT_VERSION = "2026-12-v1";
export const TEXT_LIMIT = 900;

export const RELATIONSHIPS = {
  membro: "Sou membro da Casa",
  frequento: "Frequento, mas não sou membro",
  visitante: "Já visitei a Casa",
  ainda_nao_visitei: "Ainda não visitei",
} as const;

export const RATINGS = [
  { key: "fe", title: "Como está sua vida com Deus hoje?", category: "Sua caminhada", description: "Responda como se sente hoje. Se preferir, passe para a próxima pergunta." },
  { key: "oracao", title: "Como está o seu tempo de oração?", category: "Sua caminhada", description: "Pense em como tem sido seu tempo de oração no dia a dia. Esta pergunta é opcional." },
  { key: "leitura", title: "Como está o seu tempo de leitura da Palavra?", category: "Sua caminhada", description: "Pense em como tem sido sua leitura da Bíblia no dia a dia. Esta pergunta é opcional." },
  { key: "cultos", title: "O que você tem achado dos cultos na Casa?", category: "Sua experiência" },
  { key: "louvor", title: "Como você avalia o louvor?", category: "Sua experiência" },
  { key: "recepcao", title: "Como você avalia a recepção da Casa?", category: "Sua experiência" },
  { key: "kids", title: "Como você avalia a escolinha Casa Kids?", category: "Sua experiência" },
  { key: "palavras", title: "O que você tem achado das pregações?", category: "Sua experiência" },
  { key: "horarios", title: "O que você acha dos horários dos cultos?", category: "Sua experiência", description: "Quarta às 19h30 e domingo às 19h." },
] as const;
export const STARS = ["Muito ruim", "Ruim", "Regular", "Bom", "Ótimo"] as const;
export const FASTING_QUESTION = "Você tem feito jejum frequentemente?";
export const FASTING = {
  frequente: "Sim, com frequência",
  as_vezes: "Às vezes",
  nao: "Não tenho feito",
} as const;
export const MINISTRIES = [
  ["cafe", "Café"], ["casa_kids", "Casa Kids"], ["connect_consolidacao", "Connect — Consolidação"],
  ["connect_recepcao", "Connect — Recepção"], ["cozinha", "Cozinha"], ["intercessao", "Intercessão"],
  ["louvor", "Louvor"], ["mesa_de_som", "Mesa de Som"], ["midias_fotos", "Mídias — Fotos"],
  ["midias_stories", "Mídias — Stories"], ["midias_transmissao", "Mídias — Transmissão"], ["projecao", "Projeção"],
] as const;
export const CHANNELS = [
  ["whatsapp", "WhatsApp oficial"],
  ["grupo", "Grupo da Casa no WhatsApp"],
  ["instagram", "Instagram"],
  ["app", "Aplicativo da Casa"],
  ["site", "Site da Casa"],
] as const;
export const HOME_GROUP = { sim: "Sim", nao: "Não", talvez: "Quero saber mais" } as const;
export const FEEDBACK_BREAKDOWNS = {
  relationship: { title: "Quem respondeu", choices: Object.entries(RELATIONSHIPS) },
  fasting: { title: "Frequência de jejum", choices: Object.entries(FASTING) },
  homeGroup: { title: "Grupos caseiros em 2027", choices: Object.entries(HOME_GROUP) },
  channels: { title: "Canais que conhecem ou usam", choices: CHANNELS },
  ministries: { title: "Ministérios que conhecem", choices: MINISTRIES },
} as const;
export const WRITING = {
  pregacoes: "O que você melhoraria nas pregações?",
  temas: "Que assunto você gostaria que fosse tratado na igreja?",
  ministerios: "O que você melhoraria nos ministérios que conhece?",
  grupoCaseiro: "O que ajudaria você a participar de um grupo caseiro?",
  solicitacao: "Você quer fazer algum pedido ou solicitação à Casa?",
  sugestoes: "O que podemos melhorar como igreja e comunidade?",
  ajudar: "Como você gostaria de ajudar?",
} as const;

export type RatingKey = typeof RATINGS[number]["key"];
export type FeedbackBreakdown = keyof typeof FEEDBACK_BREAKDOWNS;
type FilterField = RatingKey | FeedbackBreakdown;
export type FeedbackFilter = {
  field: FilterField;
  option: string;
  title: string;
  label: string;
  match: { column: "relationship"; value: string } | { column: "answers"; value: Record<string, unknown> };
};

export function getFeedbackFilter(field: unknown, option: unknown): FeedbackFilter | null {
  if (typeof field !== "string" || typeof option !== "string") return null;
  const rating = RATINGS.find(({ key }) => key === field);
  if (rating) {
    if (!/^[1-5]$/.test(option)) return null;
    const score = Number(option);
    return {
      field: rating.key, option, title: rating.title, label: `${score} de 5 · ${STARS[score - 1]}`,
      match: { column: "answers", value: { ratings: { [rating.key]: score } } },
    };
  }
  if (!Object.hasOwn(FEEDBACK_BREAKDOWNS, field)) return null;
  const breakdown = field as FeedbackBreakdown;
  const { title, choices } = FEEDBACK_BREAKDOWNS[breakdown];
  const picked = choices.find(([key]) => key === option);
  if (!picked) return null;
  return {
    field: breakdown, option, title, label: picked[1],
    match: breakdown === "relationship"
      ? { column: "relationship", value: option }
      : { column: "answers", value: { [breakdown]: breakdown === "channels" || breakdown === "ministries" ? [option] : option } },
  };
}

export function feedbackResponsesHref(filter?: { field: FilterField; option: string } | null, page = 1) {
  const params = new URLSearchParams({ aba: "respostas" });
  if (filter) {
    params.set("campo", filter.field);
    params.set("opcao", filter.option);
  }
  if (page > 1) params.set("pagina", String(page));
  return `/admin/pesquisa?${params}`;
}

export type TextKey = keyof typeof WRITING;
export type FeedbackAnswers = {
  ratings: Partial<Record<RatingKey, number | null>>;
  fasting?: keyof typeof FASTING | null;
  ministries: string[];
  channels: string[];
  homeGroup: keyof typeof HOME_GROUP | "";
  text: Partial<Record<TextKey, string>>;
};

export function normalizeFeedbackPhone(value: string) {
  if (!/^[\d+()\s.-]{10,23}$/.test(value)) return "";
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 13 && digits.startsWith("55") ? digits.slice(2) : digits;
  return /^[1-9]{2}9\d{8}$/.test(national) ? national : "";
}

function record(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function choices(value: unknown, options: ReadonlyArray<readonly [string, string]>) {
  if (!Array.isArray(value) || value.length > options.length) return null;
  const items = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string" || !options.some(([id]) => id === item) || items.has(item)) return null;
    items.add(item);
  }
  return [...items];
}

export function parseFeedback(value: unknown) {
  if (!record(value) || value.consent !== true || value.version !== CONSENT_VERSION) return null;
  const { id, name, phone, relationship, contactAllowed, answers } = value;
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return null;
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 || !/\p{L}/u.test(name) || /[\p{Cc}]/u.test(name)) return null;
  const mobile = typeof phone === "string" && normalizeFeedbackPhone(phone);
  if (!mobile || typeof relationship !== "string" || !Object.hasOwn(RELATIONSHIPS, relationship) || typeof contactAllowed !== "boolean") return null;
  if (!record(answers) || !record(answers.ratings) || !record(answers.text)) return null;
  const ministries = choices(answers.ministries, MINISTRIES);
  const channels = choices(answers.channels, CHANNELS);
  const homeGroup = answers.homeGroup;
  if (!ministries || !channels || typeof homeGroup !== "string" || (homeGroup !== "" && !Object.hasOwn(HOME_GROUP, homeGroup))) return null;
  const fasting = answers.fasting ?? null;
  if (fasting !== null && (typeof fasting !== "string" || !Object.hasOwn(FASTING, fasting))) return null;
  const ratings: FeedbackAnswers["ratings"] = {};
  for (const [key, score] of Object.entries(answers.ratings)) {
    if (!RATINGS.some((rating) => rating.key === key)) return null;
    if (score !== null && (typeof score !== "number" || !Number.isInteger(score) || score < 1 || score > 5)) return null;
    ratings[key as RatingKey] = score;
  }
  const text: FeedbackAnswers["text"] = {};
  for (const [key, entry] of Object.entries(answers.text)) {
    if (!Object.hasOwn(WRITING, key) || typeof entry !== "string" || entry.length > TEXT_LIMIT || entry.includes("\0")) return null;
    const trimmed = entry.trim();
    if (trimmed) text[key as TextKey] = trimmed;
  }
  if (!Object.values(ratings).some((score) => typeof score === "number") && fasting === null && !ministries.length && !channels.length && !homeGroup && !Object.keys(text).length) return null;
  return {
    id, respondent_name: name.trim(), phone: mobile, relationship: relationship as keyof typeof RELATIONSHIPS,
    consent_version: CONSENT_VERSION, contact_allowed: contactAllowed,
    answers: { ratings, fasting: fasting as FeedbackAnswers["fasting"], ministries, channels, homeGroup: homeGroup as FeedbackAnswers["homeGroup"], text },
  };
}
