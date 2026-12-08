'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CalendarDays } from 'lucide-react';

const ViewingRequestForm = dynamic(() => import('@/components/forms/viewing-request-form').then((module) => module.ViewingRequestForm), {
  loading: () => <p role="status" className="text-sm text-ink-600">Cargando formulario…</p>,
});

export function PropertyViewing({ propertyId, propertyTitle, reservationFee }: {
  propertyId: string;
  propertyTitle: string;
  reservationFee: number;
}) {
  const [opened, setOpened] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <section id="solicitar-visita" aria-labelledby="viewing-title" className="rounded-2xl border border-ink-100 bg-white p-4 sm:p-7">
      <h2 ref={heading} id="viewing-title" tabIndex={-1} className="font-display text-2xl font-semibold">Solicita una visita</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-600">Indica cuándo puedes visitar la vivienda y revisa tus datos antes de enviar la solicitud.</p>
      {!opened ? (
        <button type="button" onClick={() => { setOpened(true); heading.current?.focus({ preventScroll: true }); }}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink-900 px-4 text-sm font-bold text-white hover:bg-ink-700">
          <CalendarDays size={17} aria-hidden /> Abrir formulario de visita
        </button>
      ) : (
        <div className="mt-6"><ViewingRequestForm propertyId={propertyId} propertyTitle={propertyTitle} reservationFee={reservationFee} /></div>
      )}
    </section>
  );
}
