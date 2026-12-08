import { ExternalLink, MapPin } from 'lucide-react';
import type { Property } from '@/types/database';

export function PropertyLocation({ property }: { property: Property }) {
  const { address, district, sub_district, city, postal_code, latitude, longitude } = property;
  const location = [
    ['Dirección', address], ['Barrio', district], ['Subbarrio', sub_district], ['Municipio', city], ['Código postal', postal_code],
  ].filter(([, value]) => Boolean(value));
  const coordinates = latitude !== null && longitude !== null &&
    Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  const query = coordinates
    ? `${latitude},${longitude}`
    : [address, district, postal_code, city].filter(Boolean).join(', ');
  if (!location.length && !coordinates) return null;

  const mapQuery = query ? encodeURIComponent(coordinates ? query : `${query}, España`) : '';

  return (
    <section id="ubicacion" className="border-t border-ink-100 pt-7" aria-labelledby="location-title">
      <h2 id="location-title" className="flex items-center gap-2 font-display text-2xl font-semibold"><MapPin size={21} className="text-canal-600" aria-hidden /> Ubicación</h2>
      {!!location.length && (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {location.map(([label, value]) => (
            <div key={label} className="min-w-0 break-words text-sm"><dt className="text-ink-600">{label}</dt><dd className="mt-0.5 font-bold">{value}</dd></div>
          ))}
        </dl>
      )}
      {mapQuery && (
        <details className="mt-5 overflow-hidden rounded-2xl border border-ink-100 bg-white">
          <summary className="cursor-pointer px-4 py-3.5 text-sm font-bold text-ink-900">Mostrar mapa{!coordinates && !address ? ' de la zona' : ''}</summary>
          <iframe src={`https://maps.google.com/maps?q=${mapQuery}&z=${coordinates || address ? 15 : 12}&output=embed`}
            title={coordinates || address ? 'Mapa de ubicación de la vivienda' : 'Mapa de la zona de la vivienda'}
            loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="h-64 w-full border-0 sm:h-80" />
        </details>
      )}
      {mapQuery && <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer"
        className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-canal-700 hover:underline">
        Abrir en Google Maps <ExternalLink size={15} aria-hidden />
      </a>}
    </section>
  );
}
