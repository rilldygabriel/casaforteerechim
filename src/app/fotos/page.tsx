import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  LATEST_CULT_ALBUM,
  LATEST_CULT_DATE_LABEL,
  LATEST_CULT_TITLE,
} from "@/lib/cult-album";
import { DECEMBER_SIXTH_ALBUM } from "@/lib/cult-album-2026-12-06";
import AlbumGallery from "./album-gallery";
import PhotoTabs from "./photo-tabs";
import "./album.css";

export const metadata: Metadata = {
  title: `Fotos do culto — ${LATEST_CULT_DATE_LABEL}`,
  description: "Álbum completo do Culto de Domingo da Igreja Casa Forte.",
};

export default async function PhotosPage({ searchParams }: { searchParams: Promise<{ album?: string }> }) {
  const { album } = await searchParams;
  const isArchived = album === "2026-12-06";
  const photos = isArchived ? DECEMBER_SIXTH_ALBUM : LATEST_CULT_ALBUM;
  const title = isArchived ? "Culto de Domingo" : LATEST_CULT_TITLE;
  const date = isArchived ? "6 de dezembro" : LATEST_CULT_DATE_LABEL;

  return <main className="cult-album-page">
    <header className="cult-album-header">
      <Link href="/#o-que-esta-rolando"><Image src="/images/logo-casa-forte.png" alt="Igreja Casa Forte" width={170} height={66} priority /></Link>
      <Link href="/#o-que-esta-rolando">Voltar ao site</Link>
    </header>
    <PhotoTabs active="cultos" />
    {isArchived ? <div className="home-featured-photo-link">
      <Link href="/fotos">Ver o álbum mais recente</Link>
    </div> : null}
    <section className="cult-album-hero">
      <p><span /> Momentos da Casa</p>
      <h1>Álbum completo</h1>
      <div><strong>{title} · {date}</strong><span>{photos.length} fotos em alta qualidade</span></div>
      <p>Toque em uma foto para abrir, passar para os lados e baixar o arquivo original.</p>
    </section>
    <AlbumGallery key={date} photos={photos} title={`${title} — ${date}`} showAllOption />
  </main>;
}
