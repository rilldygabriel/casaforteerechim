import Link from "next/link";
import { CHANNELS, FASTING, HOME_GROUP, MINISTRIES, RATINGS, RELATIONSHIPS, STARS } from "@/lib/casa-feedback";
import styles from "./results.module.css";

type VoteCounts = Record<string, number | undefined>;
type RatingStats = { rated: number; points: number; distribution: VoteCounts };
export type SurveyOverview = {
  total: number;
  ratings: Record<string, RatingStats | undefined>;
  facets: Partial<Record<"relationship" | "fasting" | "homeGroup" | "channels" | "ministries", VoteCounts>>;
};

function isMap(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isSurveyOverview(value: unknown): value is SurveyOverview {
  return isMap(value) && typeof value.total === "number" && Number.isSafeInteger(value.total) &&
    value.total >= 0 && isMap(value.ratings) && isMap(value.facets);
}

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function SelectionCounts({ title, counts, choices }: {
  title: string; counts: VoteCounts | undefined; choices: ReadonlyArray<readonly [string, string]>;
}) {
  return <section className={styles.selection}>
    <h3>{title}</h3>
    <dl>{choices.map(([key, label]) => <div key={key}>
      <dt>{label}</dt><dd>{number.format(counts?.[key] ?? 0)}</dd>
    </div>)}</dl>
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
        <p>Notas de 1 a 5 em toda a pesquisa. Perguntas puladas não entram na média.</p>
        <div className={styles.metrics}>{RATINGS.map(({ key, title }) => {
          const rating = ratings[key];
          return <article key={key} className={styles.ratingCard}>
            <h3>{title}</h3>
            {rating?.rated ? <>
              <p className={styles.ratingScore}><strong>{number.format(rating.points / rating.rated)}<small>/5</small></strong>
                <span>{number.format(rating.rated)} {rating.rated === 1 ? "avaliação" : "avaliações"}</span></p>
              <ul className={styles.distribution} aria-label="Quantidade por nota">{STARS.map((label, index) => {
                const votes = rating.distribution[String(index + 1)] ?? 0;
                return <li key={label}>
                  <span>{index + 1} · {label}</span><progress aria-hidden="true" value={votes} max={rating.rated}/>
                  <strong>{number.format(votes)}</strong>
                </li>;
              })}</ul>
            </> : <p>Sem avaliações até agora.</p>}
          </article>;
        })}</div>
      </section>
      <section className={styles.card} aria-labelledby="survey-choices">
        <h2 id="survey-choices">O que marcaram na pesquisa</h2>
        <p>Ministérios e canais aceitam mais de uma escolha por resposta.</p>
        <div className={styles.metrics}>
          <SelectionCounts title="Quem respondeu" counts={facets.relationship} choices={Object.entries(RELATIONSHIPS)}/>
          <SelectionCounts title="Frequência de jejum" counts={facets.fasting} choices={Object.entries(FASTING)}/>
          <SelectionCounts title="Grupos caseiros em 2027" counts={facets.homeGroup} choices={Object.entries(HOME_GROUP)}/>
          <SelectionCounts title="Canais que conhecem ou usam" counts={facets.channels} choices={CHANNELS}/>
          <SelectionCounts title="Ministérios que conhecem" counts={facets.ministries} choices={MINISTRIES}/>
        </div>
      </section>
    </>}
  </>;
}
