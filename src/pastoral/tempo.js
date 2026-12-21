export function tempoDeCasa(value, now = new Date()) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])(?:-\d\d)?$/.exec(value || "");
  if (!match) return "Não informado";
  const parts = new Intl.DateTimeFormat("pt-BR", {
    year: "numeric",
    month: "numeric",
    timeZone: "America/Sao_Paulo",
  }).formatToParts(now);
  const current = (k) => Number(parts.find((x) => x.type === k).value);
  const total =
    (current("year") - Number(match[1])) * 12 +
    current("month") -
    Number(match[2]);
  if (total < 0) return "Conferir data de entrada";
  if (!total) return "Desde este mês";
  const years = Math.floor(total / 12),
    months = total % 12;
  return [
    years && (years === 1 ? "1 ano" : years + " anos"),
    months && (months === 1 ? "1 mês" : months + " meses"),
  ]
    .filter(Boolean)
    .join(" e ");
}
