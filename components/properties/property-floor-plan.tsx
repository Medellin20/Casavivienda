'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { PropertyImage } from '@/types/database';

const zoomLevels = [100, 125, 150, 200, 250];

export function PropertyFloorPlan({ plans }: { plans: PropertyImage[] }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(0);
  const plan = plans[active];
  if (!plan) return null;

  return (
    <section id="plano" aria-labelledby="floor-plan-title" className="border-t border-ink-100 pt-7">
      <h2 id="floor-plan-title" className="font-display text-2xl font-semibold">Plano de la vivienda</h2>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {plans.length > 1 && plans.map((item, index) => (
          <button key={item.id} type="button" aria-pressed={index === active}
            onClick={() => { setActive(index); setZoom(0); }} className="rounded-lg border border-ink-200 px-3 py-2 text-sm font-bold aria-pressed:bg-ink-900 aria-pressed:text-white">
            Plano {index + 1}
          </button>
        ))}
        <button type="button" onClick={() => setZoom(zoom - 1)} disabled={zoom === 0} aria-label="Reducir plano"
          className="grid h-11 w-11 place-items-center rounded-full border border-ink-200 bg-white disabled:opacity-50"><Minus size={17} aria-hidden /></button>
        <output className="min-w-12 text-center text-sm font-bold">{zoomLevels[zoom]} %</output>
        <button type="button" onClick={() => setZoom(zoom + 1)} disabled={zoom === zoomLevels.length - 1} aria-label="Ampliar plano"
          className="grid h-11 w-11 place-items-center rounded-full border border-ink-200 bg-white disabled:opacity-50"><Plus size={17} aria-hidden /></button>
        <button type="button" onClick={() => setZoom(0)} disabled={zoom === 0} aria-label="Restablecer tamaño del plano"
          className="grid h-11 w-11 place-items-center rounded-full border border-ink-200 bg-white disabled:opacity-50"><RotateCcw size={17} aria-hidden /></button>
      </div>
      <div key={plan.id} tabIndex={zoom ? 0 : undefined} role="region" aria-label="Vista desplazable del plano"
        className="mt-3 aspect-[4/3] overflow-auto overscroll-contain rounded-2xl border border-ink-100 bg-white">
        <div className="relative" style={{ width: `${zoomLevels[zoom]}%`, height: `${zoomLevels[zoom]}%` }}>
          <Image src={plan.url} alt={`Plano arquitectónico ${active + 1} de la vivienda`} fill className="object-contain"
            sizes={zoom ? '1500px' : '(max-width: 1023px) 100vw, 760px'} />
        </div>
      </div>
    </section>
  );
}
