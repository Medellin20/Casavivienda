'use client';

import { useState } from 'react';

export function PropertyDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = useState(false);
  const limit = 360;
  const long = description.length > limit;
  const text = long && !expanded ? `${description.slice(0, limit).trimEnd()}…` : description;

  return (
    <section>
      <h2 className="mb-3 font-display text-2xl font-semibold">Descripción</h2>
      <p id="listing-description" className="whitespace-pre-wrap break-words leading-relaxed text-ink-700">{text}</p>
      {long && (
        <button type="button" aria-expanded={expanded} aria-controls="listing-description"
          onClick={() => setExpanded((current) => !current)} className="mt-2 inline-flex min-h-11 items-center font-semibold text-canal-700 underline">
          {expanded ? 'Leer menos' : 'Leer más'}
        </button>
      )}
    </section>
  );
}
