export const PASTORAL_OWNER = "34944370-8853-4c1b-866b-8c80b4e59829";
export function canOpenPastoral(
  id: string | undefined,
  profile: { is_admin: boolean | null; approval_status: string | null } | null,
) {
  return (
    id === PASTORAL_OWNER &&
    profile?.is_admin === true &&
    profile.approval_status === "approved"
  );
}
export const relations = [
  "Cônjuge",
  "Pai",
  "Mãe",
  "Filho(a)",
  "Irmão(ã)",
  "Avô(ó)",
  "Neto(a)",
  "Tio(a)",
  "Sobrinho(a)",
  "Primo(a)",
  "Sogro(a)",
  "Genro ou nora",
  "Cunhado(a)",
  "Responsável",
  "Dependente",
  "Outro",
];

function record(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === "object" && !Array.isArray(x);
}
const key = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const person = (v: unknown) =>
  key(v) || (typeof v === "string" && /^visit-\d+$/.test(v));
const label = (v: unknown) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= 100;
export function validState(s: unknown) {
  if (
    !record(s) ||
    !record(s.profiles) ||
    !Array.isArray(s.extra) ||
    !Array.isArray(s.ministries) ||
    !Array.isArray(s.links)
  )
    return false;
  const kinds = new Map([
    ["pontualidade", "stars"],
    ["frequencia", "stars"],
    ["comprometimento", "stars"],
    ["fidelidade", "yn"],
    ["primiciante", "yn"],
    ["discipulado", "yn"],
    ["potencial_lider", "yn"],
  ]);
  for (const item of [...s.extra, ...s.ministries])
    if (!record(item) || !key(item.key) || !label(item.name)) return false;
  for (const c of s.extra) {
    if (kinds.has(c.key) || !["stars", "yn"].includes(c.type)) return false;
    kinds.set(c.key, c.type);
  }
  const pairs = new Set();
  for (const l of s.links) {
    if (
      !record(l) ||
      !key(l.id) ||
      !person(l.a) ||
      !relations.includes(String(l.role))
    )
      return false;
    if (l.b) {
      const pair = [l.a, l.b].sort().join(":");
      if (l.a === l.b || !person(l.b) || pairs.has(pair)) return false;
      pairs.add(pair);
    } else if (!label(l.name)) return false;
  }
  for (const [id, p] of Object.entries(s.profiles)) {
    if (!person(id) || !record(p)) return false;
    for (const [k, v] of Object.entries(p)) {
      if (k === "ratings") {
        if (!record(v)) return false;
        for (const [criterion, answer] of Object.entries(v)) {
          const kind = kinds.get(criterion);
          if (
            (criterion === "primiciante" || criterion === "fidelidade") &&
            answer === "sem_informacao"
          )
            continue;
          if (
            kind === "stars"
              ? !(
                  typeof answer === "number" &&
                  Number.isInteger(answer) &&
                  answer >= 1 &&
                  answer <= 5
                )
              : !(kind === "yn" && typeof answer === "boolean")
          )
            return false;
        }
      } else if (k === "notes") {
        if (typeof v !== "string" || v.length > 6000) return false;
      } else if (k === "mentor") {
        if (v !== null && (!person(v) || v === id)) return false;
      } else if (k === "ministries") {
        if (
          !Array.isArray(v) ||
          !v.every(
            (x) => typeof x === "string" && /^[a-z0-9_-]{1,100}$/i.test(x),
          )
        )
          return false;
      } else return false;
    }
  }
  return true;
}
