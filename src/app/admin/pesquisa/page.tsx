import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CHANNELS, FASTING, FASTING_QUESTION, feedbackResponsesHref, getFeedbackFilter, HOME_GROUP, MINISTRIES, RATINGS, RELATIONSHIPS, STARS, WRITING, type FeedbackAnswers, type FeedbackFilter, type TextKey } from "@/lib/casa-feedback";
import { canOpenPastoral, PASTORAL_OWNER } from "@/lib/pastoral-policy";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseServiceClient } from "@/lib/supabase/service";
import FeedbackOverview, { isSurveyOverview } from "./overview";
import styles from "./results.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Respostas da pesquisa", robots: { index: false, follow: false } };

type Row = {
  id: string; created_at: string; respondent_name: string; phone: string; contact_allowed: boolean;
  relationship: keyof typeof RELATIONSHIPS; answers: FeedbackAnswers;
};
const pageSize = 25;
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const labelList = (keys: string[], options: ReadonlyArray<readonly [string, string]>) =>
  options.filter(([key]) => keys.includes(key)).map(([, label]) => label).join(", ") || "Não informado";

type Params = Promise<Record<string, string | string[] | undefined>>;
export default async function FeedbackResults({ searchParams }: { searchParams: Params }) {
  const session = await getSupabaseServerClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) redirect("/admin/login");
  if (user.id !== PASTORAL_OWNER) notFound();
  const { data: profile } = await session.from("member_profiles").select("is_admin,approval_status").eq("user_id", user.id).maybeSingle();
  if (!canOpenPastoral(user.id, profile)) notFound();
  const params = await searchParams;
  const requestedFilter = params.campo !== undefined || params.opcao !== undefined;
  const filter = getFeedbackFilter(params.campo, params.opcao);
  if (requestedFilter && !filter) redirect(feedbackResponsesHref());
  const individual = Boolean(filter) || params.aba === "respostas" || (params.aba === undefined && params.pagina !== undefined);
  const database = getSupabaseServiceClient();
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/admin">← Painel administrativo</Link>
      <p className={styles.kicker}>ACESSO EXCLUSIVO · PR. RILLDY</p>
      <h1>Respostas da pesquisa</h1>
      <p>Veja as classificações de toda a pesquisa ou abra uma resposta para ler as avaliações, pedidos e sugestões daquela pessoa.</p>
      <Link href="/pesquisa" target="_blank" rel="noreferrer">Abrir formulário público ↗</Link>
    </header>
    <nav className={styles.tabs} aria-label="Área privada da pesquisa">
      <Link href="/admin/pesquisa" aria-current={!individual ? "page" : undefined} prefetch={false}>Visão geral</Link>
      <Link href={feedbackResponsesHref()} aria-current={individual ? "page" : undefined} prefetch={false}>Respostas individuais</Link>
    </nav>
    {individual ? <IndividualResults database={database} filter={filter} query={params.pagina}/> : <OverviewResults database={database}/>}
  </main>;
}

async function OverviewResults({ database }: { database: ReturnType<typeof getSupabaseServiceClient> }) {
  const { data, error } = await database.rpc("casa_feedback_overview");
  if (error || !isSurveyOverview(data)) return <p className={styles.card} role="alert">Não foi possível carregar a visão geral agora.</p>;
  return <FeedbackOverview overview={data}/>;
}

async function IndividualResults({ database, filter, query }: {
  database: ReturnType<typeof getSupabaseServiceClient>; filter: FeedbackFilter | null; query: unknown;
}) {
  const page = typeof query === "string" && /^\d{1,5}$/.test(query) ? Math.max(1, Number(query)) : 1;
  const start = (page - 1) * pageSize;
  function scopedRows(columns: string, options?: { head: true; count: "exact" }) {
    const rows = database.from("casa_feedback_responses").select(columns, options);
    if (!filter) return rows;
    return filter.match.column === "relationship"
      ? rows.eq("relationship", filter.match.value)
      : rows.contains("answers", filter.match.value);
  }

  const [list, total] = await Promise.all([
    scopedRows("id,created_at,respondent_name,phone,relationship,contact_allowed,answers")
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(start, start + pageSize - 1).returns<Row[]>(),
    scopedRows("id", { head: true, count: "exact" }),
  ]);
  const rows = list.data ?? [];
  const count = total.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / pageSize));

  if (!total.error && page > pages) redirect(feedbackResponsesHref(filter, pages));
  if (list.error || total.error) return <p className={styles.card} role="alert">Não foi possível consultar as respostas agora.</p>;
  return <section className={styles.card} aria-labelledby="individual">
        <h2 id="individual">{filter ? "Quem marcou esta resposta" : "Respostas individuais"}</h2>
        {filter && <div className={styles.activeFilter}>
          <p>{filter.title}<br/><strong>{filter.label}</strong> · {number.format(count)} {count === 1 ? "resposta" : "respostas"}</p>
          <Link href={feedbackResponsesHref()} prefetch={false}>Ver todas as respostas</Link>
        </div>}
        {rows.length > 0 && <p>Mostrando {number.format(start + 1)}–{number.format(start + rows.length)} de {number.format(count)}. Abra o nome de uma pessoa para ver os detalhes.</p>}
        {rows.length === 0 ? <p>{filter ? "Nenhuma resposta corresponde a esta opção." : "Ainda não há respostas."}</p> : rows.map((row) =>
          <details key={row.id} className={styles.entry}>
            <summary><strong>{row.respondent_name}</strong><span>{date.format(new Date(row.created_at))} · {RELATIONSHIPS[row.relationship]}</span></summary>
            <div className={styles.answer}>
              <p><strong>Celular:</strong> ({row.phone.slice(0, 2)}) {row.phone.slice(2, 7)}-{row.phone.slice(7)} · {row.contact_allowed ? "Autorizou contato sobre a pesquisa" : "Não autorizou contato sobre a pesquisa"}</p>
              <dl className={styles.facts}>
                {RATINGS.map(({ key, title }) => {
                  const score = row.answers.ratings[key];
                  return <div key={key}><dt>{title}</dt><dd>{typeof score === "number" ? `${score}/5 · ${STARS[score - 1]}` : "Não avaliado"}</dd></div>;
                })}
                <div><dt>{FASTING_QUESTION}</dt><dd>{row.answers.fasting ? FASTING[row.answers.fasting] : "Não informado"}</dd></div>
                <div><dt>Ministérios que conhece</dt><dd>{labelList(row.answers.ministries, MINISTRIES)}</dd></div>
                <div><dt>Canais que conhece ou usa</dt><dd>{labelList(row.answers.channels, CHANNELS)}</dd></div>
                <div><dt>Grupo caseiro em 2027</dt><dd>{row.answers.homeGroup ? HOME_GROUP[row.answers.homeGroup] : "Não informado"}</dd></div>
                {Object.entries(WRITING).map(([key, title]) => {
                  const answer = row.answers.text[key as TextKey];
                  return answer ? <div key={key}><dt>{title}</dt><dd>{answer}</dd></div> : null;
                })}
              </dl>
            </div>
          </details>
        )}
        {pages > 1 && <nav className={styles.pages} aria-label="Páginas de respostas">
          {page > 1 && <Link href={feedbackResponsesHref(filter, page - 1)} prefetch={false}>← Anterior</Link>}
          <span>Página {page} de {pages}</span>
          {page < pages && <Link href={feedbackResponsesHref(filter, page + 1)} prefetch={false}>Próxima →</Link>}
        </nav>}
      </section>;
}
