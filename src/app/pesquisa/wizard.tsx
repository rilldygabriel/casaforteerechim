"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  CHANNELS, CONSENT_VERSION, FASTING, FASTING_QUESTION, HOME_GROUP, MINISTRIES, RATINGS, RELATIONSHIPS, STARS, TEXT_LIMIT, WRITING,
  normalizeFeedbackPhone, parseFeedback, type FeedbackAnswers, type TextKey,
} from "@/lib/casa-feedback";
import styles from "./survey.module.css";

const STEPS = [
  "identidade", ...RATINGS.flatMap(({ key }) => key === "oracao" ? [key, "jejum" as const] : [key]), "pregacoes", "temas", "ministerios",
  "comunicacao", "canais", "grupo", "solicitacao", "sugestoes", "consentimento",
] as const;
const EMPTY: FeedbackAnswers = { ratings: {}, text: {}, channels: [], ministries: [], homeGroup: "" };
const OFFICIAL_WHATSAPP = "https://wa.me/5554992640253";
const CONTACTS = [
  { name: "Instagram da Casa", detail: "Cultos, notícias e bastidores", href: "https://www.instagram.com/casaforteerechim", icon: "instagram" },
  { name: "WhatsApp · Pr. Rilldy", detail: "Fale com o pastor", href: "https://wa.me/5554993217227", icon: "chat" },
  { name: "WhatsApp · Pra. Lisi", detail: "Fale com a pastora", href: "https://wa.me/5554991619014", icon: "chat" },
  { name: "Grupo da Casa", detail: "Acompanhe os avisos no WhatsApp", href: "https://chat.whatsapp.com/Ix3EKdZymHEAhYpgVqUzQG?mode=gi_t", icon: "people" },
  { name: "Cadastre-se no app", detail: "Crie sua conta na Área da Família", href: "/familia/cadastro", icon: "phone" },
] as const;

function SignalIcon({ name }: { name: typeof CONTACTS[number]["icon"] }) {
  const paths: Record<typeof name, ReactNode> = {
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
    chat: <path d="M21 11.5a8.5 8.5 0 0 1-12 7.8L4 21l1.5-4.6A8.5 8.5 0 1 1 21 11.5ZM8.5 11.5h.01m3.5 0h.01m3.5 0h.01"/>,
    people: <><circle cx="12" cy="8" r="3"/><path d="M6 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M4 8a2.5 2.5 0 0 0 0 5m16-5a2.5 2.5 0 0 1 0 5M2 19v-2a3 3 0 0 1 2-2.5m18 4.5v-2a3 3 0 0 0-2-2.5"/></>,
    phone: <><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Core({ score = 0 }: { score?: number }) {
  return <svg className={styles.core} viewBox="0 0 240 240" aria-hidden="true">
    <circle className={styles.coreOuter} cx="120" cy="120" r="111" pathLength="96"/>
    <circle className={styles.coreSweep} cx="120" cy="120" r="96" pathLength="100"/>
    <circle className={styles.coreInner} cx="120" cy="120" r="79"/>
    <circle className={styles.coreTicks} cx="120" cy="120" r="65" pathLength="40"/>
    <path className={styles.coreMark} d="M87 152v-49l33-27 33 27v49m-52 0v-32l19-16 19 16v32m-66 0h94"/>
    {Array.from({ length: 5 }, (_, index) => <rect className={index < score ? styles.levelOn : styles.levelOff} key={index} x={91 + 12 * index} y={166} width="9" height="3" rx="1.5"/>)}
  </svg>;
}

function MissionSignal() {
  return <svg className={styles.missionGlobe} viewBox="0 0 280 246" aria-hidden="true">
    <g className={styles.globeGrid}>
      <circle cx="140" cy="122" r="91"/>
      <ellipse cx="140" cy="122" rx="45" ry="91"/>
      <path d="M49 122h182M65 70h150M65 174h150"/>
    </g>
    <g className={styles.globeOrbit} transform="rotate(-24 140 122)">
      <ellipse cx="140" cy="122" rx="132" ry="40"/>
      <circle cx="18" cy="137" r="4"/>
      <circle cx="251" cy="100" r="4"/>
    </g>
    <g className={styles.globeMark}>
      <circle cx="140" cy="122" r="42"/>
      <path d="M140 96v52m-17-36h34"/>
    </g>
    <path className={styles.globePoints} d="M56 23v14m-7-7h14m167 178v14m-7-7h14M238 42v8m-4-4h8"/>
  </svg>;
}

function Option({ type, name, value, selected, onChange, children }: {
  type: "radio" | "checkbox"; name: string; value: string; selected: boolean; onChange: () => void; children: ReactNode;
}) {
  return <label className={styles.option}>
    <input type={type} name={name} value={value} checked={selected} onChange={onChange}/>
    <span>{children}</span>
  </label>;
}

export default function FeedbackWizard() {
  const [index, setIndex] = useState(-1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [answers, setAnswers] = useState<FeedbackAnswers>(EMPTY);
  const [consent, setConsent] = useState(false);
  const [contactAllowed, setContactAllowed] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const submission = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (index === STEPS.length) {
      window.scrollTo({ top: 0, behavior: "instant" });
      heading.current?.focus({ preventScroll: true });
    } else if (index >= 0) {
      heading.current?.focus();
    }
  }, [index]);

  const key = STEPS[index];
  const rating = RATINGS.find((item) => item.key === key);
  const score = rating ? answers.ratings[rating.key] : undefined;
  const atEnd = key === "consentimento";
  const completed = index === STEPS.length;

  function advance(next: number) {
    setError("");
    setIndex(next);
  }
  function toggle(group: "ministries" | "channels", id: string) {
    setAnswers((previous) => ({
      ...previous,
      [group]: previous[group].includes(id) ? previous[group].filter((entry) => entry !== id) : [...previous[group], id],
    }));
  }
  function writing(field: TextKey, placeholder: string, separateLabel = false) {
    return <div className={styles.writing}>
      {separateLabel && <label htmlFor={field}>{WRITING[field]}</label>}
      <textarea id={field} name={field} aria-label={separateLabel ? undefined : WRITING[field]}
        placeholder={placeholder} maxLength={TEXT_LIMIT} rows={3} value={answers.text[field] ?? ""}
        onChange={(event) => setAnswers((previous) => ({ ...previous, text: { ...previous.text, [field]: event.target.value } }))}/>
      <small>{answers.text[field]?.length ?? 0}/{TEXT_LIMIT}</small>
    </div>;
  }

  async function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (key === "identidade") {
      if (name.trim().length < 2 || !/\p{L}/u.test(name)) return setError("Digite seu nome.");
      if (!normalizeFeedbackPhone(phone)) return setError("Informe um celular válido com DDD. Exemplo: (54) 99999-9999.");
      if (!relationship) return setError("Escolha como você se relaciona com a Casa.");
    }
    if (!atEnd) return advance(index + 1);
    if (!consent) return setError("Marque a autorização para enviar suas respostas. A participação é voluntária.");

    const id = submission.current ??= crypto.randomUUID();
    const payload = { id, name, phone, relationship, consent, contactAllowed, website, version: CONSENT_VERSION, answers };
    if (!parseFeedback(payload)) return setError("Responda pelo menos uma pergunta da pesquisa para enviar.");
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/pesquisa", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        return setError(failure?.message ?? "Não foi possível enviar agora. Tente novamente.");
      }
      setName("");
      setPhone("");
      setAnswers(EMPTY);
      setConsent(false);
      setContactAllowed(false);
      advance(STEPS.length);
    } catch {
      setError("Não conseguimos conectar. Suas respostas continuam nesta tela; tente novamente.");
    } finally {
      setSending(false);
    }
  }

  let title: string;
  let category: string;
  let detail: string | undefined;
  let fields: ReactNode;

  if (rating) {
    title = rating.title;
    category = rating.category;
    detail = "description" in rating ? rating.description : "Escolha de uma a cinco estrelas, ou prossiga sem avaliar.";
    fields = <fieldset className={styles.rating}>
      <legend className={styles.srOnly}>{rating.title}</legend>
      <div className={styles.stars}>
        {STARS.map((label, item) => <label key={label} className={styles.star} data-lit={typeof score === "number" && item < score} data-current={score === item + 1}>
          <input type="radio" name={rating.key} value={item + 1} checked={score === item + 1}
            aria-label={`${item + 1} ${item === 0 ? "estrela" : "estrelas"} — ${label}`}
            onChange={() => setAnswers((old) => ({ ...old, ratings: { ...old.ratings, [rating.key]: item + 1 } }))}/>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2.8 2.9 5.8 6.4.9-4.6 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4-4.6-4.6 6.4-.9Z"/></svg>
          <span aria-hidden="true">{item + 1}</span>
          <span className={styles.starName} aria-hidden="true">{label}</span>
        </label>)}
      </div>
      <p className={styles.ratingLabel} aria-live="polite">{typeof score === "number" ? `${score}/5 · ${STARS[score - 1]}` : "Sem nota escolhida"}</p>
      <Option type="radio" name={rating.key} value="skip" selected={score === null}
        onChange={() => setAnswers((old) => ({ ...old, ratings: { ...old.ratings, [rating.key]: null } }))}>
        {rating.category === "Sua caminhada" ? "Prefiro não responder" : "Não conheço / não se aplica"}
      </Option>
    </fieldset>;
  } else {
    switch (key) {
      case "identidade":
        title = "Vamos nos conhecer?";
        category = "Identificação";
        detail = "Não é preciso ter cadastro. Seu nome e celular ficam junto da resposta no painel privado. Se você for menor de idade, peça ao seu responsável para responder com os dados dele.";
        fields = <>
          <div className={styles.inputs}>
            <label>Seu nome<input name="name" autoComplete="name" maxLength={100} required value={name} onChange={(event) => setName(event.target.value)}/></label>
            <label>Celular com DDD<input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={23} placeholder="(54) 99999-9999" required value={phone} onChange={(event) => setPhone(event.target.value)}/></label>
          </div>
          <fieldset><legend>Como você se relaciona com a Casa?</legend>
            <div className={styles.options}>{Object.entries(RELATIONSHIPS).map(([id, label]) =>
              <Option key={id} type="radio" name="relationship" value={id} selected={id === relationship} onChange={() => setRelationship(id)}>{label}</Option>)}</div>
          </fieldset>
        </>;
        break;
      case "jejum":
        title = FASTING_QUESTION;
        category = "Sua caminhada";
        detail = "Se preferir, você pode seguir sem responder.";
        fields = <fieldset>
          <legend className={styles.srOnly}>{FASTING_QUESTION}</legend>
          <div className={styles.options}>
            {Object.entries(FASTING).map(([id, label]) =>
              <Option key={id} type="radio" name="fasting" value={id} selected={answers.fasting === id}
                onChange={() => setAnswers((old) => ({ ...old, fasting: id as keyof typeof FASTING }))}>{label}</Option>)}
            <Option type="radio" name="fasting" value="skip" selected={answers.fasting === null}
              onChange={() => setAnswers((old) => ({ ...old, fasting: null }))}>Prefiro não responder</Option>
          </div>
        </fieldset>;
        break;
      case "pregacoes":
      case "temas":
      case "solicitacao":
        title = WRITING[key];
        category = key === "solicitacao" ? "Pedidos e opiniões" : "Palavra e ensino";
        detail = key === "solicitacao" ? "Opcional. Para algo urgente, fale pelos canais oficiais. Evite incluir dados pessoais de outras pessoas." : "Opcional. Conte com suas palavras.";
        fields = writing(key, key === "pregacoes" ? "Ex.: linguagem, exemplos, duração ou aplicação no dia a dia." : "Escreva aqui…");
        break;
      case "ministerios":
        title = "Quais ministérios você conhece de perto?";
        category = "Ministérios da Casa";
        detail = "Marque quantos quiser. Você pode deixar em branco e seguir.";
        fields = <>
          <fieldset><legend className={styles.srOnly}>Ministérios</legend>
            <div className={styles.options}>{MINISTRIES.map(([id, label]) =>
              <Option key={id} type="checkbox" name="ministries" value={id} selected={answers.ministries.includes(id)} onChange={() => toggle("ministries", id)}>{label}</Option>)}</div>
          </fieldset>
          {writing("ministerios", "Opcional: compartilhe uma opinião ou ideia sobre os ministérios.", true)}
        </>;
        break;
      case "comunicacao":
        title = "Por onde você acompanha a Casa?";
        category = "Comunicação";
        detail = "Marque todos os canais que você já conhece ou usa.";
        fields = <fieldset><legend className={styles.srOnly}>Canais que você conhece ou usa</legend>
          <div className={styles.options}>{CHANNELS.map(([id, label]) =>
            <Option key={id} type="checkbox" name="channels" value={id} selected={answers.channels.includes(id)} onChange={() => toggle("channels", id)}>{label}</Option>)}</div>
        </fieldset>;
        break;
      case "canais":
        title = "Veja onde nos encontrar.";
        category = "Canais oficiais";
        detail = "Os links abrem separadamente e não interrompem suas respostas.";
        fields = <div className={styles.contacts}>{CONTACTS.map(({ name, href, detail: copy, icon }) =>
          <a key={name} href={href} target="_blank" rel="noopener noreferrer">
            <SignalIcon name={icon}/><span><strong>{name}</strong><small>{copy}</small></span><b aria-hidden="true">↗</b>
          </a>)}</div>;
        break;
      case "grupo":
        title = "Você gostaria de participar de um grupo caseiro em 2027?";
        category = "Grupos caseiros";
        detail = "Essa resposta não é uma inscrição.";
        fields = <>
          <fieldset><legend className={styles.srOnly}>Interesse em grupo caseiro</legend>
            <div className={styles.options}>{Object.entries(HOME_GROUP).map(([id, label]) =>
              <Option key={id} type="radio" name="homeGroup" value={id} selected={answers.homeGroup === id}
                onChange={() => setAnswers((old) => ({ ...old, homeGroup: id as FeedbackAnswers["homeGroup"] }))}>{label}</Option>)}</div>
          </fieldset>
          {writing("grupoCaseiro", "Opcional: fale sobre bairro, horário ou alguma dúvida.", true)}
        </>;
        break;
      case "sugestoes":
        title = WRITING.sugestoes;
        category = "Construindo juntos";
        detail = "Pode ser uma ideia pequena ou um projeto maior. As duas respostas são opcionais.";
        fields = <>{writing("sugestoes", "O que você gostaria de ver diferente?")}{writing("ajudar", "Com seu tempo, um talento ou uma ideia…", true)}</>;
        break;
      default:
        title = "Tudo pronto para enviar?";
        category = "Privacidade e envio";
        detail = "Enviar é voluntário. Esta pesquisa não cria cadastro, inscrição nem assinatura de mensagens.";
        fields = <>
          <div className={styles.privacy}>
            <p>A Igreja Casa Forte Erechim usa seu nome, celular e respostas para entender a experiência na Casa, planejar melhorias e avaliar pedidos. As perguntas sobre vida com Deus, oração, jejum e leitura da Bíblia são opcionais. As respostas ficam em área restrita ao pastor responsável e não serão publicadas.</p>
            <p>Você pode solicitar acesso, correção ou exclusão das respostas e retirar sua autorização pelo <a href={OFFICIAL_WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp oficial da Casa</a>. Leia a <Link href="/politica-de-privacidade" target="_blank" rel="noopener noreferrer">política de privacidade</Link>.</p>
          </div>
          <Option type="checkbox" name="consent" value="yes" selected={consent} onChange={() => setConsent(!consent)}>
            Autorizo o uso do meu nome, celular e respostas, incluindo o que eu tiver decidido contar sobre minha vida com Deus, para as finalidades acima.
          </Option>
          <Option type="checkbox" name="contact" value="yes" selected={contactAllowed} onChange={() => setContactAllowed(!contactAllowed)}>
            A Casa pode me chamar no WhatsApp para conversar sobre o que respondi. (Opcional)
          </Option>
        </>;
    }
  }

  return <main className={styles.shell}>
    <div className={styles.frame}>
      <header className={styles.chrome}>
        <Link href="/" className={styles.brand}><span aria-hidden="true">◇</span> IGREJA CASA FORTE <small>ERECHIM / RS</small></Link>
        <span className={styles.status}><i/> {completed ? "RESPOSTA RECEBIDA" : "PESQUISA ABERTA"}</span>
      </header>
      {index < 0 ? <section className={styles.hero} aria-labelledby="survey-intro">
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>01 / ESCUTA DA CASA</p>
          <h1 id="survey-intro">Sua voz<br/><em>na Casa.</em></h1>
          <p>Como é viver a Casa para você? Conte o que está bom, o que pode melhorar e o que gostaria de construir com a gente.</p>
          <button className={styles.primary} type="button" onClick={() => advance(0)}>Começar pesquisa <span aria-hidden="true">↗</span></button>
          <small>Para membros e visitantes · Sem cadastro · Participação voluntária</small>
        </div>
        <div className={styles.visual}><Core/><span>CASA FORTE / ESCUTA ATIVA</span></div>
      </section> : completed ? <section className={styles.completion} aria-labelledby="survey-complete">
        <div className={styles.completionCopy}>
          <p className={styles.kicker}><span aria-hidden="true">✓</span> Resposta recebida</p>
          <h1 id="survey-complete" ref={heading} tabIndex={-1}>Muito obrigado <em>pela sua participação!</em></h1>
          <p className={styles.completionNote}>Sua resposta ajuda a Casa a crescer.</p>
          <p className={styles.mission}>Vamos avançar com o Evangelho de Jesus, para que Ele seja conhecido em todos os lugares e nações.</p>
          <Link className={styles.primary} href="/">Voltar para a Casa <span aria-hidden="true">→</span></Link>
        </div>
        <div className={styles.completionArt} aria-hidden="true">
          <MissionSignal/>
          <span>CASA FORTE / ATÉ AS NAÇÕES</span>
        </div>
      </section> : <section className={styles.console} aria-label="Questionário">
        <aside className={styles.sidebar} aria-label="Andamento da pesquisa">
          <Core score={score ?? 0}/>
          <div className={styles.counter}><strong>{String(index + 1).padStart(2, "0")}</strong><span>/ {STEPS.length}</span></div>
          <progress max={STEPS.length} value={index} aria-label="Etapas concluídas"/>
          <p>ESCUTA DA CASA</p>
        </aside>
        <form className={styles.panel} onSubmit={next}>
          <div key={key} className={styles.step}>
            <p className={styles.kicker}>{String(index + 1).padStart(2, "0")} / {category}</p>
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
            {detail && <p className={styles.detail}>{detail}</p>}
            <div className={styles.fields}>{fields}</div>
          </div>
          <div className={styles.trap} aria-hidden="true"><label>Deixe em branco<input tabIndex={-1} name="website" autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)}/></label></div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.actions}>
            <button className={styles.back} type="button" onClick={() => advance(index - 1)} disabled={sending}>← Voltar</button>
            <button className={styles.primary} type="submit" disabled={sending}>{sending ? "Enviando…" : atEnd ? "Enviar respostas" : "Continuar"} <span aria-hidden="true">→</span></button>
          </div>
        </form>
      </section>}
      <footer className={styles.footer}><span>CASA FORTE // SUA VOZ NA CASA</span><span>ESCUTA · CUIDADO · COMUNIDADE</span></footer>
    </div>
  </main>;
}
