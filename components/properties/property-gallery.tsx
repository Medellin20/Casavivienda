'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { PropertyWatermark } from '@/components/properties/property-watermark';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { PropertyImage } from '@/types/database';

export function PropertyGallery({ images, title }: { images: PropertyImage[]; title: string | null }) {
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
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
    <section aria-label="Fotos del anuncio">
      <div className="relative overflow-hidden rounded-2xl bg-ink-100">
        <div ref={track} role="region" aria-label="Carrusel de fotos" tabIndex={images.length > 1 ? 0 : undefined}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            goTo(active + (event.key === 'ArrowLeft' ? -1 : 1));
          }}
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget;
            if (clientWidth) setActive(Math.min(images.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))));
          }}
          className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:aspect-[2/1] lg:max-h-[34rem]">
          {images.map((image, index) => (
            <div key={image.id} className="relative w-full shrink-0 snap-start">
              <Image src={image.url} alt={image.alt_text || title || `Foto ${index + 1}`}
                fill priority={index === 0} sizes="(max-width: 1024px) 100vw, 1216px" className="object-cover" />
              <PropertyWatermark className="left-3 right-auto" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => goTo(active - 1)} aria-label="Foto anterior"
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow sm:left-5"><ChevronLeft /></button>
            <button type="button" onClick={() => goTo(active + 1)} aria-label="Foto siguiente"
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow sm:right-5"><ChevronRight /></button>
          </>
        )}
        <button type="button" aria-label={`Ampliar la foto ${active + 1} de ${images.length}`}
          onClick={() => { setExpanded(true); dialog.current?.showModal(); }}
          className="absolute bottom-3 right-3 flex items-center min-h-11 gap-2 rounded-full bg-ink-950/90 px-4 text-sm font-bold text-white">
          <Expand size={15} aria-hidden /> <span className="hidden sm:inline">Ampliar</span> {active + 1}/{images.length}
        </button>
      </div>
      {images.length > 1 && (
        <div aria-label="Miniaturas de la galería" className="mt-3 flex snap-x flex-wrap gap-2 sm:gap-3">
          {images.slice(0, 6).map((image, index) => (
            <button key={image.id} type="button" onClick={() => goTo(index)} aria-current={index === active ? 'true' : undefined}
              aria-label={`Mostrar foto ${index + 1}`} className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg border-2 border-transparent aria-current:border-canal-600 sm:h-16 sm:w-24">
              <Image src={image.url} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <dialog ref={dialog} onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          goTo(active + (event.key === 'ArrowLeft' ? -1 : 1));
        }
      }} onClose={() => setExpanded(false)} aria-label="Foto ampliada"
        className="fixed inset-0 h-[90dvh] max-h-none w-[96vw] max-w-none rounded-xl bg-ink-950 text-white backdrop:bg-black/80">
        <div className="relative h-full w-full">
          {expanded && <Image src={images[active].url} alt={images[active].alt_text || title || `Foto ${active + 1}`}
            fill sizes="96vw" className="object-contain" />}
          {expanded && <PropertyWatermark className="left-3 right-auto" />}
          <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}
            className="absolute right-3 top-3 rounded-full bg-ink-950/85 p-2"><X /></button>
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => goTo(active - 1)} aria-label="Foto anterior"
                className="absolute left-2 top-1/2 rounded-full bg-ink-950/85 p-2"><ChevronLeft /></button>
              <button type="button" onClick={() => goTo(active + 1)} aria-label="Foto siguiente"
                className="absolute right-2 top-1/2 rounded-full bg-ink-950/85 p-2"><ChevronRight /></button>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
