'use client';

import { useState } from 'react';

export function PropertyDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = useState(false);
  const limit = 360;
  const long = description.length > limit;
  const text = long && !expanded ? `${description.slice(0, limit).trimEnd()}…` : description;

  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">Description</h2>
      <p id="listing-description" className="whitespace-pre-wrap break-words leading-relaxed text-ink-700">{text}</p>
      {long && (
        <button type="button" aria-expanded={expanded} aria-controls="listing-description"
          onClick={() => setExpanded((current) => !current)} className="mt-2 font-semibold text-canal-700 underline">
          {expanded ? 'Lire moins' : 'Lire plus'}
        </button>
      )}
    </section>
  );
}
