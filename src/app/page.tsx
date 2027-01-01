import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";
import ThemedHomeCover from "@/components/themed-home-cover";
import HomeQuickNav from "@/components/home-quick-nav";
import HomeSectionMotion from "@/components/home-section-motion";
import BirthdayCarousel from "@/components/birthday-carousel";
import PixCopyButton from "@/components/pix-copy-button";
import ProgramsSection from "@/components/programs-section";
import MinistryPublicEvents from "@/components/ministry-public-events";
import HousePlaylists from "@/components/house-playlists";
import SiteBackButton from "@/components/site-back-button";
import SiteRefreshButton from "@/components/site-refresh-button";
import SiteAssistantTrigger from "@/components/site-assistant-trigger";
import SiteNotificationBell from "@/components/site-notification-bell";
import VerseOfDayCard from "@/components/verse-of-day-card";
import TestimonialsSection from "@/components/testimonials-section";
import { LATEST_CULT_DATE_LABEL, LATEST_CULT_DATE_SHORT, LATEST_CULT_TITLE } from "@/lib/cult-album";
import { NEW_YEAR_2027_HOME_PHOTOS } from "@/lib/cult-album-2027-01-01";
import AlbumGallery from "./fotos/album-gallery";
import "./fotos/album.css";

// Mantém as datas das próximas programações atualizadas sem exigir um novo deploy.
export const revalidate = 300;

const WHATSAPP_URL =
  "https://wa.me/5554992640253?text=Ol%C3%A1%21%20Quero%20conhecer%20a%20Igreja%20Casa%20Forte.";
const FIRST_VISIT_URL =
  "https://wa.me/5554992640253?text=Ol%C3%A1%21%20Quero%20ir%20%C3%A0%20Casa%20pela%20primeira%20vez.%20Como%20funciona%3F";
const ACCEPT_JESUS_URL =
  "https://wa.me/5554992640253?text=Ol%C3%A1%21%20Eu%20quero%20aceitar%20Jesus%20e%20preciso%20de%20ajuda%20para%20dar%20meu%20pr%C3%B3ximo%20passo.";
const MAPS_URL = "https://maps.app.goo.gl/wAtHfmS7cFcFP5UC9?g_st=ic";
const YOUTUBE_URL = "https://youtube.com/@igrejacasaforte-erechim5031";
// Exibe a Palavra mais recente publicada no canal da igreja.
const LATEST_MESSAGE_TITLE = "DEUS NÃO ABENÇOA A NEGLIGÊNCIA | Pr. Rilldy";
const LATEST_MESSAGE_URL = "https://www.youtube.com/watch?v=D34JUvMg3Mk";
const LATEST_MESSAGE_EMBED_URL =
  "https://www.youtube-nocookie.com/embed/D34JUvMg3Mk?rel=0";
const INSTAGRAM_URL = "https://www.instagram.com/casaforteerechim";
const CASA_MUSIC_URL = "https://youtube.com/@casafortemusic";
const PASTOR_CHANNEL_URL = "https://ig.me/j/AbbdKixwGYdyTwoi/";
const GROUP_URL =
  "https://chat.whatsapp.com/Ix3EKdZymHEAhYpgVqUzQG?mode=gi_t";
const PHOTO_ARCHIVE_FOLDERS = [
  {
    date: LATEST_CULT_DATE_SHORT,
    title: LATEST_CULT_TITLE,
    url: "/fotos",
  },
  {
    date: "27/12",
    title: "Culto de Domingo",
    url: "/fotos?album=2026-12-27",
  },
  {
    date: "20/12",
    title: "Culto de Natal e Cantata",
    url: "/fotos?album=2026-12-20",
  },
  {
    date: "13/12",
    title: "Culto de Domingo e Batismo",
    url: "/fotos?album=2026-12-13",
  },
  {
    date: "06/12",
    title: "Culto de Domingo",
    url: "/fotos?album=2026-12-06",
  },
  {
    date: "29/11",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1DWWoGoDF3MB-Nbg-L-RvdWeJj9y-P_bN",
  },
  {
    date: "22/11",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1vZ9uYen1CuOAxvWd4yU2FC0885Pp-ea4",
  },
  {
    date: "15/11",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1vDytbWarfyI_O2gBw0PGGV-RKSEhq2Yn",
  },
  {
    date: "08/11",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1FiCgnbkDb837ja7NlXsk2kSObHTdGat7",
  },
  {
    date: "04/11",
    title: "Culto de Quarta",
    url: "https://drive.google.com/drive/folders/1_qi1ecGQbqIL8jFwqCy1RghSG7yJpp8u",
  },
  {
    date: "01/11",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1LmCrmc6Yn4veBJ-Ml4-ahFgQ5MfMEcpf",
  },
  {
    date: "25/10",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1jKWZkI7KpfwjQr2ZrZQtG9qh6EnzWulp",
  },
  {
    date: "18/10",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1-zlBmJVQF13igQ6sK9h6cvMx0Y5RcDsS",
  },
  {
    date: "11/10",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1dGF-HtU5hwSaNnTchNZhYrOqd1_Vpmct",
  },
  {
    date: "10/10",
    title: "Tarde da Alegria",
    url: "/fotos/eventos",
  },
  {
    date: "07/10",
    title: "Culto de Quarta",
    url: "https://drive.google.com/drive/folders/1vUL12fNtUNUppi7GWHcfl_2JZpdvJkNW",
  },
  {
    date: "04/10",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1q2Zo4082yHWynwZSTRrJtSzTIIoKSBOc",
  },
  {
    date: "27/09",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1XIaJ0tQIDvqZBT-cMeOrS2C3hdR7eEKF",
  },
  {
    date: "20/09",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1HbHC5Am7iiKwCUp4bncVUcw-8aLIb4Po",
  },
  {
    date: "13/09",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1bYCACHsYCcfn3mQ_aqM7E8UA-nYz-zEZ",
  },
  {
    date: "06/09",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1G48FaHE67jq7OgwZt6aah-r0Yq4mmS4_",
  },
  {
    date: "02/09",
    title: "Culto de Quarta na Casa",
    url: "https://drive.google.com/drive/folders/1KC2qKf6aFM82YEvkzFq8ehraSmfBIJ5W",
  },
  {
    date: "30/08",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1Ne9Gd-nAru2--Jvfeq3o_u84kq4czog3",
  },
  {
    date: "23/08",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/14GaYvtySzxvjI4fH5xfNcpBl03zkgzej",
  },
  {
    date: "16/08",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1gQpN-4u6v-vRZmgPRoPyXBNrjfZwZWOK",
  },
  {
    date: "09/08",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/13sF21-Fzfp8tyzfcvlPHWyugBabSxD6h",
  },
  {
    date: "02/08",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1IGnUA1xfrI6j1SJnWWElMblnN6wwmABQ",
  },
  {
    date: "26/07",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1TInw-3LUzBaKKEUJ5V_60rJbYmCCIUEo",
  },
  {
    date: "25/07",
    title: "Núcleo Teens",
    url: "https://drive.google.com/drive/folders/1ns8EApdh8IAYqlu-MHMk5w2YgKlae_hl",
  },
  {
    date: "19/07",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1yzaEqUTo51ujr6KShIY2KjOgglW5WDd_",
  },
  {
    date: "12/07",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1DsX2nr2E6Y9qKmTQkDYCuF87XpOWdk7m",
  },
  {
    date: "05/07",
    title: "Culto de Domingo",
    url: "https://drive.google.com/drive/folders/1I5W-WPtTQtw8NIwfrUi2omDQUCwSsh23",
  },
  {
    date: "01/07",
    title: "Culto de Quarta",
    url: "https://drive.google.com/drive/folders/1-fH9xXpUwmSMueDmlhB1uD0-PtGAJOaZ",
  },
] as const;
const PASTOR_RILLDY_WHATSAPP_URL =
  "https://wa.me/5554993217227?text=Ol%C3%A1%2C%20Pastor%20Rilldy%21";
const PASTORA_LISI_WHATSAPP_URL =
  "https://wa.me/5554991619014?text=Ol%C3%A1%2C%20Pastora%20Lisi%21";
const PASTORA_PAMELA_WHATSAPP_URL =
  "https://wa.me/5554999468565?text=Ol%C3%A1%2C%20Pastora%20Pamela%21";
const PASTOR_HERRISON_WHATSAPP_URL =
  "https://wa.me/5554999468558?text=Ol%C3%A1%2C%20Pastor%20Herrison%21";
const PASTORA_ELI_WHATSAPP_URL =
  "https://wa.me/5554991460455?text=Ol%C3%A1%2C%20Pastora%20Eli%21";
const PASTOR_AIRTON_WHATSAPP_URL =
  "https://wa.me/5554999897786?text=Ol%C3%A1%2C%20Pastor%20Airton%21";

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      className="home-icon"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="home-icon"
      viewBox="0 0 20 20"
      fill="none"
    >
      <rect x="4.25" y="8.25" width="11.5" height="8" rx="2" />
      <path d="M6.75 8.25V6.5a3.25 3.25 0 0 1 6.5 0v1.75M10 11.5v1.75" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.1 12.7c0-2.4 2-3.6 2.1-3.7a4.5 4.5 0 0 0-3.6-2c-1.5-.2-3 .9-3.8.9-.8 0-2-1-3.3-.9a4.8 4.8 0 0 0-4 2.4c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4a10.6 10.6 0 0 0 1.4-2.9 4.2 4.2 0 0 1-2.5-3.6ZM14.6 5.4a4.2 4.2 0 0 0 1-3 4.3 4.3 0 0 0-2.8 1.4 4 4 0 0 0-1 2.9 3.6 3.6 0 0 0 2.8-1.3Z" />
    </svg>
  );
}

function GooglePlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path fill="#00d1ff" d="M3.7 2.5c-.4.4-.7 1-.7 1.8v15.4c0 .8.3 1.4.7 1.8l.1.1 8.6-8.7v-.2L3.8 2.4l-.1.1Z" />
      <path fill="#ffd500" d="m15.3 15.8-2.9-2.9v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1-.2Z" />
      <path fill="#ff3a44" d="m15.4 15.9-3-3L3.7 21.6c.7.7 1.7.8 2.9.1l8.8-5.8Z" />
      <path fill="#00e676" d="M15.4 9.9 6.6 2.3c-1.2-.7-2.2-.6-2.9.1l8.7 10.3 3-2.8Z" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="home-page">
      <HomeSectionMotion />
      <header className="home-header">
        <div className="home-header-topline">
          <Link className="home-brand" href="/" aria-label="Casa Forte — início">
            <Image
              src="/images/logo-casa-forte.png"
              alt="Igreja Casa Forte"
              width={220}
              height={85}
              priority
            />
          </Link>

          <div className="home-header-tools" aria-label="Controles do site">
            <SiteNotificationBell />
            <SiteBackButton />
            <ThemeToggle />
            <SiteRefreshButton />
            <SiteAssistantTrigger />
          </div>
        </div>

        <nav className="home-nav" aria-label="Acesso rápido">
          <HomeQuickNav />
          <span className="home-app-downloads" aria-label="Baixar o aplicativo">
            <a
              href="/api/app-download/ios?source=home_header"
              target="_blank"
              rel="noreferrer"
              aria-label="Baixar Casa Forte Erechim na App Store"
            >
              <AppleIcon />
              <span><small>Baixar no</small>iPhone</span>
            </a>
            <a
              href="/api/app-download/android?source=home_header"
              target="_blank"
              rel="noreferrer"
              aria-label="Baixar Casa Forte Erechim no Google Play"
            >
              <GooglePlayIcon />
              <span><small>Baixar no</small>Android</span>
            </a>
          </span>
        </nav>
      </header>

      <div className="home-featured-photo-link">
        <Link href="/fotos">
          Ver fotos: {LATEST_CULT_TITLE} · {LATEST_CULT_DATE_SHORT}
          <ArrowIcon />
        </Link>
      </div>

      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-panel">
          <div className="home-hero-copy">
            <p className="home-kicker">Uma igreja para chamar de Casa</p>
            <h1 id="home-title">
              Você tem um
              <strong>lugar aqui.</strong>
            </h1>
            <p>
              Viva Jesus, construa vínculos e cresça em família. Não ande
              sozinho. Vem pra Casa.
            </p>
            <a
              className="home-inline-link"
              href={FIRST_VISIT_URL}
              target="_blank"
              rel="noreferrer"
            >
              Quero visitar a Casa
              <ArrowIcon />
            </a>
          </div>

          <ThemedHomeCover />
        </div>

        <div className="home-entry-grid" aria-label="Escolha seu acesso">
          <Link href="/visitante">
            <span>Quero me conectar</span>
            <strong>Sou visitante</strong>
            <ArrowIcon />
          </Link>
          <Link href="/familia">
            <span>Esta é a minha igreja</span>
            <strong>Sou da Casa</strong>
            <ArrowIcon />
          </Link>
          <Link href="/noticias">
            <span>Informação e comunhão</span>
            <strong>Notícias da Casa</strong>
            <ArrowIcon />
          </Link>
        </div>
      </section>

      <ProgramsSection mapsUrl={MAPS_URL} />
      <MinistryPublicEvents />

      <section
        className="home-block home-generosity"
        aria-labelledby="generosity-title"
      >
        <div className="home-section-heading">
          <p className="home-kicker">Semeie com propósito</p>
          <h2 id="generosity-title">Generosidade</h2>
          <p>
            Copie a chave oficial com um toque, sem sair da página inicial.
          </p>
        </div>

        <div className="home-generosity-grid">
          <article>
            <span>01</span>
            <h3>Primícias</h3>
            <p>Uma expressão de honra e gratidão pelas primeiras conquistas.</p>
            <strong>54 99321-7227</strong>
            <PixCopyButton
              pixKey="54993217227"
              label="Clique para copiar"
              className="home-copy-button"
            />
          </article>
          <article>
            <span>02</span>
            <h3>Dízimos e ofertas</h3>
            <p>Sua contribuição sustenta a missão e tudo o que construímos.</p>
            <strong>46.534.858/0001-37</strong>
            <PixCopyButton
              pixKey="46534858000137"
              label="Clique para copiar"
              className="home-copy-button"
            />
          </article>
        </div>
      </section>

      <VerseOfDayCard />

      <section
        className="home-block home-moments"
        id="o-que-esta-rolando"
        aria-labelledby="moments-title"
      >
        <div className="home-section-heading home-section-heading-row">
          <div>
            <p className="home-kicker">Vida acontecendo</p>
            <h2 id="moments-title">O que está rolando na Casa</h2>
          </div>
          <p>
            Gente real, comunhão verdadeira e uma família crescendo em Jesus.
          </p>
        </div>

        <Link className="home-gallery-download" href="/fotos">
          {LATEST_CULT_TITLE} · {LATEST_CULT_DATE_SHORT} · {NEW_YEAR_2027_HOME_PHOTOS.length} fotos
          <ArrowIcon />
        </Link>
        <div className="home-cult-gallery">
          <AlbumGallery
            photos={NEW_YEAR_2027_HOME_PHOTOS}
            title={`${LATEST_CULT_TITLE} — ${LATEST_CULT_DATE_LABEL}`}
            initialCount={20}
            showAllOption
          />
        </div>
        <Link
          className="home-gallery-download"
          href="/fotos"
        >
          Ver todas as fotos e baixar em alta qualidade
          <ArrowIcon />
        </Link>
      </section>

      <section
        className="home-block home-message"
        aria-labelledby="message-title"
      >
        <div className="home-message-copy">
          <p className="home-kicker">Palavra que transforma</p>
          <h2 id="message-title">Assista à última Palavra da Casa</h2>
          <p>{LATEST_MESSAGE_TITLE}</p>
          <a href={LATEST_MESSAGE_URL} target="_blank" rel="noreferrer">
            Abrir no YouTube
            <ArrowIcon />
          </a>
        </div>
        <div className="home-message-player">
          <iframe
            src={LATEST_MESSAGE_EMBED_URL}
            title={LATEST_MESSAGE_TITLE}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </section>

      <HousePlaylists />

      <section
        className="home-block home-connections"
        aria-labelledby="connections-title"
      >
        <article className="home-useful-links">
          <div className="home-section-heading">
            <p className="home-kicker">Tudo em um só lugar</p>
            <h2 id="connections-title">Links úteis da Casa</h2>
            <p>
              Acesse nossos canais, grupos e conteúdos oficiais com segurança.
            </p>
          </div>

          <div className="home-useful-links-grid">
            <Link href="/pesquisa">
              <span className="home-useful-icon" aria-hidden="true">◈</span>
              <strong>Pesquisa da Casa</strong>
            </Link>
            <Link href="/biblia">
              <span className="home-useful-icon" aria-hidden="true">B</span>
              <strong>Bíblia</strong>
            </Link>
            <a href={GROUP_URL} target="_blank" rel="noreferrer">
              <span className="home-useful-icon" aria-hidden="true">W</span>
              <strong>Grupo da Casa</strong>
            </a>
            <a href={PASTOR_CHANNEL_URL} target="_blank" rel="noreferrer">
              <span className="home-useful-icon" aria-hidden="true">P</span>
              <strong>Canal do Pastor</strong>
            </a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
              <span className="home-useful-icon" aria-hidden="true">IG</span>
              <strong>Instagram</strong>
            </a>
            <a href={YOUTUBE_URL} target="_blank" rel="noreferrer">
              <span className="home-useful-icon" aria-hidden="true">YT</span>
              <strong>YouTube</strong>
            </a>
            <a href={CASA_MUSIC_URL} target="_blank" rel="noreferrer">
              <span className="home-useful-icon" aria-hidden="true">♪</span>
              <strong>Casa Music</strong>
            </a>
            <a href={MAPS_URL} target="_blank" rel="noreferrer">
              <span className="home-useful-icon" aria-hidden="true">●</span>
              <strong>Como chegar</strong>
            </a>
          </div>
        </article>

        <article
          className="home-prayer-card"
          aria-labelledby="home-prayer-title"
        >
          <div className="home-prayer-intro">
            <p className="home-kicker">Nós queremos caminhar com você</p>
            <h2 id="home-prayer-title">Preciso de oração</h2>
            <p>
              Conte o que está acontecendo. Seu pedido será recebido com
              cuidado pela nossa equipe de intercessão.
            </p>
            <Link className="home-prayer-cta" href="/oracao">
              Preciso de oração
              <ArrowIcon />
            </Link>
          </div>
        </article>
      </section>

      <section className="home-block home-resources">
        <article className="home-jesus-card">
          <p className="home-kicker">O seu maior passo</p>
          <h2>Quero aceitar Jesus</h2>
          <p>
            Você não precisa caminhar sozinho. Fale com a nossa equipe e
            comece hoje uma nova história.
          </p>
          <a href={ACCEPT_JESUS_URL} target="_blank" rel="noreferrer">
            Quero conversar
            <ArrowIcon />
          </a>
        </article>

        <article className="home-photo-links">
          <p className="home-kicker">Memórias da Casa</p>
          <h2>Últimas fotos</h2>
          <div className="home-photo-links-list">
            {PHOTO_ARCHIVE_FOLDERS.slice(0, 5).map((folder) => (
              <a
                href={folder.url}
                key={folder.url}
                target="_blank"
                rel="noreferrer"
              >
                {folder.date} · {folder.title}
                <ArrowIcon />
              </a>
            ))}
            {PHOTO_ARCHIVE_FOLDERS.length > 5 ? (
              <details className="home-photo-links-more">
                <summary>
                  <span className="home-photo-links-more-label">Veja mais</span>
                  <span className="home-photo-links-less-label">Ver menos</span>
                  <ArrowIcon />
                </summary>
                <div>
                  {PHOTO_ARCHIVE_FOLDERS.slice(5).map((folder) => (
                    <a
                      href={folder.url}
                      key={folder.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {folder.date} · {folder.title}
                      <ArrowIcon />
                    </a>
                  ))}
                </div>
              </details>
            ) : null}
          </div>
        </article>
      </section>

      <section
        className="home-block home-pastors"
        aria-labelledby="pastors-title"
      >
        <div className="home-section-heading">
          <p className="home-kicker">Cuidado pastoral</p>
          <h2 id="pastors-title">Conecte-se com os pastores</h2>
        </div>

        <div className="home-pastor-grid home-pastor-grid-featured">
          <a
            href={PASTOR_RILLDY_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
          >
            <Image
              src="/images/pastor-rilldy.jpg"
              alt="Pastor Rilldy"
              fill
              sizes="(max-width: 720px) 50vw, 50vw"
            />
            <span>
              <small>Pastor</small>
              <strong>Pr. Rilldy</strong>
              <em>WhatsApp</em>
            </span>
          </a>
          <a
            href={PASTORA_LISI_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
          >
            <Image
              src="/images/pastora-lisy.jpg"
              alt="Pastora Lisi"
              fill
              sizes="(max-width: 720px) 50vw, 50vw"
            />
            <span>
              <small>Pastora</small>
              <strong>Pra. Lisi</strong>
              <em>WhatsApp</em>
            </span>
          </a>
        </div>

        <div
          className="home-pastor-grid home-pastor-grid-team"
          aria-label="Equipe pastoral"
        >
          <article className="home-pastor-card">
            <Image
              src="/images/pastores/pastora-pamela.webp"
              alt="Pastora Pamela"
              fill
              sizes="(max-width: 720px) 50vw, 25vw"
            />
            <span>
              <small>Pastora</small>
              <strong>Pra. Pamela</strong>
              <a
                href={PASTORA_PAMELA_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Falar com a Pastora Pamela pelo WhatsApp"
              >
                WhatsApp
              </a>
            </span>
          </article>
          <article className="home-pastor-card">
            <Image
              src="/images/pastores/pastor-erisson.webp"
              alt="Pastor Herrison"
              fill
              sizes="(max-width: 720px) 50vw, 25vw"
            />
            <span>
              <small>Pastor</small>
              <strong>Pr. Herrison</strong>
              <a
                href={PASTOR_HERRISON_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Falar com o Pastor Herrison pelo WhatsApp"
              >
                WhatsApp
              </a>
            </span>
          </article>
          <article className="home-pastor-card">
            <Image
              src="/images/pastores/pastora-eli.webp"
              alt="Pastora Eli"
              fill
              sizes="(max-width: 720px) 50vw, 25vw"
            />
            <span>
              <small>Pastora</small>
              <strong>Pra. Eli</strong>
              <a
                href={PASTORA_ELI_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Falar com a Pastora Eli pelo WhatsApp"
              >
                WhatsApp
              </a>
            </span>
          </article>
          <article className="home-pastor-card">
            <Image
              src="/images/pastores/pastor-airton.webp"
              alt="Pastor Airton"
              fill
              sizes="(max-width: 720px) 50vw, 25vw"
            />
            <span>
              <small>Pastor</small>
              <strong>Pr. Airton</strong>
              <a
                href={PASTOR_AIRTON_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Falar com o Pastor Airton pelo WhatsApp"
              >
                WhatsApp
              </a>
            </span>
          </article>
        </div>
      </section>

      <TestimonialsSection />

      <BirthdayCarousel variant="public" />

      <footer className="home-footer">
        <Image
          src="/images/logo-casa-forte.png"
          alt="Igreja Casa Forte"
          width={180}
          height={70}
        />
        <p>Rua José Reinaldo Angonezze, 319 · Erechim, RS</p>
        <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
          Fale conosco
        </a>
        <Link className="home-footer-admin" href="/admin">
          <LockIcon />
          Painel administrativo
        </Link>
      </footer>
    </main>
  );
}
