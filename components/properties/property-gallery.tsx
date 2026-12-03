'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { PropertyImage } from '@/types/database';

export function PropertyGallery({ images, title }: { images: PropertyImage[]; title: string | null }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  if (!images.length) return null;

  function goTo(index: number) {
    const slide = (index + images.length) % images.length;
    const scroller = track.current;
    if (scroller) scroller.scrollLeft = scroller.clientWidth * slide;
    setActive(slide);
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-ink-100" aria-label="Photos de l’annonce">
      <div ref={track} tabIndex={images.length > 1 ? 0 : undefined}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          goTo(active + (event.key === 'ArrowLeft' ? -1 : 1));
        }}
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          if (clientWidth) setActive(Math.min(images.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))));
        }}
        className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:aspect-[16/9]">
        {images.map((image, index) => (
          <div key={image.id} className="relative w-full shrink-0 snap-start">
            <Image src={image.url} alt={image.alt_text || title || `Photo ${index + 1}`}
              fill priority={index === 0} sizes="(max-width: 1024px) 100vw, 960px" className="object-cover" />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <button type="button" onClick={() => goTo(active - 1)} aria-label="Photo précédente"
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronLeft /></button>
          <button type="button" onClick={() => goTo(active + 1)} aria-label="Photo suivante"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronRight /></button>
        </>
      )}
      <button type="button" aria-label={`Agrandir la photo ${active + 1} sur ${images.length}`}
        onClick={() => dialog.current?.showModal()}
        className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-ink-950/85 px-3 py-2 text-sm text-white">
        <Expand size={15} /> {active + 1}/{images.length}
      </button>
      <dialog ref={dialog} aria-label="Photo agrandie"
        className="fixed inset-0 h-[90dvh] max-h-none w-[96vw] max-w-none rounded-xl bg-ink-950 text-white backdrop:bg-black/80">
        <div className="relative h-full w-full">
          <Image src={images[active].url} alt={images[active].alt_text || title || `Photo ${active + 1}`}
            fill sizes="96vw" className="object-contain" />
          <button type="button" aria-label="Fermer" onClick={() => dialog.current?.close()}
            className="absolute right-3 top-3 rounded-full bg-ink-950/85 p-2"><X /></button>
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => goTo(active - 1)} aria-label="Photo précédente"
                className="absolute left-2 top-1/2 rounded-full bg-ink-950/85 p-2"><ChevronLeft /></button>
              <button type="button" onClick={() => goTo(active + 1)} aria-label="Photo suivante"
                className="absolute right-2 top-1/2 rounded-full bg-ink-950/85 p-2"><ChevronRight /></button>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
