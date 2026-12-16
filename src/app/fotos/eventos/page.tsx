import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { TARDE_DA_ALEGRIA_ALBUM } from "@/lib/event-album-2026-10-10";
import { JOVENS_NA_PRACA_ALBUM } from "@/lib/event-album-2026-11-28";
import { DECEMBER_THIRTEENTH_ALBUM } from "@/lib/cult-album-2026-12-13";
import AlbumGallery from "../album-gallery";
import PhotoTabs from "../photo-tabs";
import "../album.css";
import "./events.css";

export const metadata: Metadata = {
  title: "Fotos de eventos — Igreja Casa Forte",
  description: "Fotos do Batismo nas Águas de 13 de dezembro de 2026 e de outros eventos da Casa. Veja e salve os registros.",
};

export default function EventPhotosPage() {
  return <main className="cult-album-page">
    <header className="cult-album-header">
      <Link href="/#o-que-esta-rolando"><Image src="/images/logo-casa-forte.png" alt="Igreja Casa Forte" width={170} height={66} priority /></Link>
      <Link href="/#o-que-esta-rolando">Voltar ao site</Link>
    </header>
    <PhotoTabs active="eventos" />
    <section className="cult-album-hero">
      <p><span /> Fotos de eventos</p>
      <h1>Memórias dos eventos</h1>
      <nav className="event-album-links" aria-label="Escolher álbum de evento">
        <a href="#batismo-nas-aguas">13/12 · Batismo nas Águas · {DECEMBER_THIRTEENTH_ALBUM.length} fotos</a>
        <a href="#jovens-na-praca">28/11 · Jovens na Praça · 88 fotos</a>
        <a href="#tarde-da-alegria">10/10 · Tarde da Alegria · 168 fotos</a>
      </nav>
    </section>
    <section id="batismo-nas-aguas" className="cult-album-hero event-album-heading">
      <h2>Batismo nas Águas</h2>
      <div><strong>Culto de 13 de dezembro de 2026</strong><span>{DECEMBER_THIRTEENTH_ALBUM.length} fotos</span></div>
      <p>Álbum completo do culto e batismo na Casa. Toque em uma foto para ampliar, navegar pelo álbum e salvar o original.</p>
    </section>
    <AlbumGallery photos={DECEMBER_THIRTEENTH_ALBUM} title="Culto de Domingo e Batismo — 13 de dezembro de 2026" />
    <section id="jovens-na-praca" className="cult-album-hero event-album-heading">
      <h2>Jovens na Praça</h2>
      <div><strong>28 de novembro de 2026</strong><span>{JOVENS_NA_PRACA_ALBUM.length} fotos</span></div>
      <p>Os registros do nosso encontro de jovens na praça. Toque em uma foto para ampliar, passar para os lados e salvar o original disponível no Drive.</p>
    </section>
    <AlbumGallery photos={JOVENS_NA_PRACA_ALBUM} title="Jovens na Praça — 28 de novembro de 2026" />
    <section id="tarde-da-alegria" className="cult-album-hero event-album-heading">
      <h2>Tarde da Alegria</h2>
      <div><strong>Kids · 10 de outubro de 2026</strong><span>{TARDE_DA_ALEGRIA_ALBUM.length} fotos em alta qualidade</span></div>
      <p>Um dia de alegria e comunhão com nossas crianças. Toque em uma foto para ampliar, passar para os lados e salvar o original.</p>
    </section>
    <AlbumGallery photos={TARDE_DA_ALEGRIA_ALBUM} title="Tarde da Alegria — 10 de outubro de 2026" />
  </main>;
}
