"use client";

import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import { cultPhotoPreview, type CultPhoto } from "@/lib/cult-album";

const PAGE_SIZE = 24;
const PHOTO_QUERY_PARAM = "foto";
const PHOTO_HISTORY_KEY = "__casaFortePhoto";

function loadOriginalOnPreviewError(event: SyntheticEvent<HTMLImageElement>, photoId: string) {
  const image = event.currentTarget;
  if (image.dataset.originalFallback === photoId) return;
  image.dataset.originalFallback = photoId;
  image.src = `/api/fotos/download?id=${encodeURIComponent(photoId)}`;
}

export default function AlbumGallery({
  photos,
  title = "Culto de domingo na Casa Forte",
  initialCount = PAGE_SIZE,
  showAllOption = false,
}: {
  photos: readonly CultPhoto[];
  title?: string;
  initialCount?: number;
  showAllOption?: boolean;
}) {
  const [visible, setVisible] = useState(initialCount);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [preparedPhoto, setPreparedPhoto] = useState<{ photoId: string; file: File } | null>(null);
  const ownsHistoryEntry = useRef(false);
  const active = activeIndex === null ? null : photos[activeIndex];
  const photoFile = active && preparedPhoto?.photoId === active.id ? preparedPhoto.file : null;

  const indexFromLocation = useCallback(() => {
    const photoId = new URL(window.location.href).searchParams.get(PHOTO_QUERY_PARAM);
    if (!photoId) return null;
    const index = photos.findIndex((photo) => photo.id === photoId);
    return index >= 0 ? index : null;
  }, [photos]);

  const setPhotoUrl = useCallback((index: number, mode: "push" | "replace") => {
    const url = new URL(window.location.href);
    url.searchParams.set(PHOTO_QUERY_PARAM, photos[index].id);
    const state = { ...(window.history.state ?? {}), [PHOTO_HISTORY_KEY]: true };
    window.history[mode === "push" ? "pushState" : "replaceState"](
      state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [photos]);

  const openPhoto = useCallback((index: number) => {
    setPhotoUrl(index, "push");
    ownsHistoryEntry.current = true;
    setActiveIndex(index);
  }, [setPhotoUrl]);

  const showPhoto = useCallback((index: number) => {
    setPhotoUrl(index, "replace");
    ownsHistoryEntry.current = true;
    setActiveIndex(index);
  }, [setPhotoUrl]);

  const closePhoto = useCallback(() => {
    if (ownsHistoryEntry.current && window.history.state?.[PHOTO_HISTORY_KEY]) {
      window.history.back();
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.delete(PHOTO_QUERY_PARAM);
    window.history.replaceState(
      { ...(window.history.state ?? {}), [PHOTO_HISTORY_KEY]: undefined },
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
    ownsHistoryEntry.current = false;
    setActiveIndex(null);
  }, []);

  useEffect(() => {
    const syncPhotoFromHistory = () => {
      const index = indexFromLocation();
      ownsHistoryEntry.current = Boolean(window.history.state?.[PHOTO_HISTORY_KEY]);
      setActiveIndex(index);
    };

    syncPhotoFromHistory();
    window.addEventListener("popstate", syncPhotoFromHistory);
    return () => window.removeEventListener("popstate", syncPhotoFromHistory);
  }, [indexFromLocation]);

  useEffect(() => {
    if (activeIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePhoto();
      if (event.key === "ArrowLeft") showPhoto((activeIndex - 1 + photos.length) % photos.length);
      if (event.key === "ArrowRight") showPhoto((activeIndex + 1) % photos.length);
    };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKey); };
  }, [activeIndex, closePhoto, photos.length, showPhoto]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    fetch(`/api/fotos/download?id=${encodeURIComponent(active.id)}`)
      .then((response) => response.ok ? response.blob() : Promise.reject())
      .then((blob) => {
        if (!cancelled) {
          setPreparedPhoto({
            photoId: active.id,
            file: new File([blob], active.filename, { type: blob.type || "image/jpeg" }),
          });
        }
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [active]);

  function savePhoto() {
    if (!active) return;
    if (photoFile && navigator.canShare?.({ files: [photoFile] })) {
      navigator.share({ files: [photoFile] }).catch(() => undefined);
      return;
    }
    const link = document.createElement("a");
    link.href = `/api/fotos/download?id=${encodeURIComponent(active.id)}`;
    link.download = active.filename;
    link.click();
  }

  return <>
    <section className="cult-album-grid" aria-label={`Fotos: ${title}`}>
      {photos.slice(0, visible).map((photo, index) => <button key={photo.id} type="button" data-orientation={photo.orientation} onClick={() => openPhoto(index)} aria-label={`Abrir foto ${index + 1} de ${photos.length}`}>
        <img src={cultPhotoPreview(photo.id, 720)} alt={`${title} — foto ${index + 1}`} loading={index < 8 ? "eager" : "lazy"} onError={(event) => loadOriginalOnPreviewError(event, photo.id)} />
        <span>Foto {index + 1}</span>
      </button>)}
    </section>
    {visible < photos.length ? <button className="cult-album-more" type="button" onClick={() => setVisible((current) => Math.min(current + PAGE_SIZE, photos.length))}>Carregar mais fotos</button> : null}
    {showAllOption && visible + PAGE_SIZE < photos.length ? (
      <button className="cult-album-more" type="button" onClick={() => setVisible(photos.length)}>
        Mostrar todas as {photos.length} fotos nesta página
      </button>
    ) : null}

    {active ? <div className="cult-lightbox" role="dialog" aria-modal="true" aria-label={`Foto ${activeIndex! + 1} de ${photos.length}`} onClick={closePhoto}>
      <div className="cult-lightbox-toolbar" onClick={(event) => event.stopPropagation()}>
        <span>{activeIndex! + 1} / {photos.length}</span>
        <button type="button" onClick={savePhoto} disabled={!photoFile}>
          {photoFile ? "Salvar foto" : "Preparando foto…"}
        </button>
      </div>
      <button className="cult-lightbox-close" type="button" onClick={(event) => { event.stopPropagation(); closePhoto(); }} aria-label="Fechar foto">×</button>
      <button className="cult-lightbox-arrow cult-lightbox-previous" type="button" aria-label="Foto anterior" onClick={(event) => { event.stopPropagation(); showPhoto((activeIndex! - 1 + photos.length) % photos.length); }}>‹</button>
      <img key={active.id} src={cultPhotoPreview(active.id, 2200)} alt={`${title} — foto ${activeIndex! + 1}`} onClick={(event) => event.stopPropagation()} onError={(event) => loadOriginalOnPreviewError(event, active.id)} />
      <button className="cult-lightbox-arrow cult-lightbox-next" type="button" aria-label="Próxima foto" onClick={(event) => { event.stopPropagation(); showPhoto((activeIndex! + 1) % photos.length); }}>›</button>
    </div> : null}
  </>;
}
