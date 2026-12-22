import Link from "next/link";
import { FEEDBACK_BREAKDOWNS, feedbackResponsesHref, RATINGS, STARS, type FeedbackBreakdown } from "@/lib/casa-feedback";
import styles from "./results.module.css";

type VoteCounts = Record<string, number | undefined>;
type RatingStats = { rated: number; points: number; distribution: VoteCounts };
export type SurveyOverview = {
  total: number;
  ratings: Record<string, RatingStats | undefined>;
  facets: Partial<Record<FeedbackBreakdown, VoteCounts>>;
};

function isMap(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isSurveyOverview(value: unknown): value is SurveyOverview {
  return isMap(value) && typeof value.total === "number" && Number.isSafeInteger(value.total) &&
    value.total >= 0 && isMap(value.ratings) && isMap(value.facets);
}

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function SelectionCounts({ field, counts }: { field: FeedbackBreakdown; counts: VoteCounts | undefined }) {
  const { title, choices } = FEEDBACK_BREAKDOWNS[field];
  return <section className={styles.selection}>
    <h3>{title}</h3>
    <ul>{choices.map(([key, label]) => {
      const votes = counts?.[key] ?? 0;
      return <li key={key}>{votes > 0
        ? <Link className={styles.voteLink} href={feedbackResponsesHref({ field, option: key })} prefetch={false}
            aria-label={`Ver quem marcou ${label} em ${title} · ${number.format(votes)}`}>
            <span>{label}</span><strong>{number.format(votes)} <span aria-hidden="true">›</span></strong>
          </Link>
        : <span className={styles.voteRow}><span>{label}</span><strong>0</strong></span>}
      </li>;
    })}</ul>
  </section>;
}

export default function FeedbackOverview({ overview }: { overview: SurveyOverview }) {
  const { total, ratings, facets } = overview;

  return <>
    <section className={styles.card} aria-labelledby="survey-total">
      <p className={styles.kicker}>TODAS AS RESPOSTAS</p>
      <h2 id="survey-total" className={styles.total}>{number.format(total)} {total === 1 ? "resposta recebida" : "respostas recebidas"}</h2>
      {total === 0 ? <p>Ainda não há respostas. Quando alguém concluir a pesquisa, as avaliações e sugestões vão aparecer aqui.</p> : <>
        <p>Visão geral de todos os envios, incluindo membros e visitantes. Cada envio é contado como uma resposta.</p>
        <Link href="/admin/pesquisa?aba=respostas" prefetch={false}>Ler as respostas individuais →</Link>
      </>}
    </section>
    {total > 0 && <>
      <section className={styles.card} aria-labelledby="survey-ratings">
        <h2 id="survey-ratings">Classificações</h2>
        <p>Toque em uma nota para ver quem a deu. Perguntas puladas não entram na média.</p>
        <div className={styles.metrics}>{RATINGS.map(({ key, title }) => {
          const rating = ratings[key];
          return <article key={key} className={styles.ratingCard}>
            <h3>{title}</h3>
            {rating?.rated ? <>
              <p className={styles.ratingScore}><strong>{number.format(rating.points / rating.rated)}<small>/5</small></strong>
                <span>{number.format(rating.rated)} {rating.rated === 1 ? "avaliação" : "avaliações"}</span></p>
              <ul className={styles.distribution} aria-label="Quantidade por nota">{STARS.map((label, index) => {
                const option = String(index + 1);
                const votes = rating.distribution[option] ?? 0;
                const row = <>
                  <span>{option} · {label}</span><progress aria-hidden="true" value={votes} max={rating.rated}/>
                  <strong>{number.format(votes)} {votes > 0 && <span aria-hidden="true">›</span>}</strong>
                </>;
                return <li key={label}>{votes > 0
                  ? <Link className={styles.voteLink} href={feedbackResponsesHref({ field: key, option })} prefetch={false}
                      aria-label={`Ver quem deu ${option} de 5 · ${label} · ${title} · ${number.format(votes)}`}>{row}</Link>
                  : <span className={styles.voteRow}>{row}</span>}
                </li>;
              })}</ul>
            </> : <p>Sem avaliações até agora.</p>}
          </article>;
        })}</div>
      </section>
      <section className={styles.card} aria-labelledby="survey-choices">
        <h2 id="survey-choices">O que marcaram na pesquisa</h2>
        <p>Toque em uma opção para ver quem a marcou. Ministérios e canais aceitam mais de uma escolha por resposta.</p>
        <div className={styles.metrics}>
          <SelectionCounts field="relationship" counts={facets.relationship}/>
          <SelectionCounts field="fasting" counts={facets.fasting}/>
          <SelectionCounts field="homeGroup" counts={facets.homeGroup}/>
          <SelectionCounts field="channels" counts={facets.channels}/>
          <SelectionCounts field="ministries" counts={facets.ministries}/>
        </div>
      </section>
    </>}
  </>;
}
