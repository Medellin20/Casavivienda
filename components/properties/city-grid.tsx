import Image from 'next/image';
import Link from 'next/link';
import { MapPin, ArrowRight } from 'lucide-react';
import type { CitySummary } from '@/lib/data/properties';
import { SPANISH_CITIES } from '@/lib/utils/constants';

function normalizeCity(city: string) {
  return city.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const localImages = new Set(SPANISH_CITIES.map(normalizeCity));

function cityImage(city: string, photo?: string) {
  const name = normalizeCity(city);
  return localImages.has(name) ? `/cities/${name}.webp` : photo || '/mediterranean-hero.webp';
}

export function CityGrid({ cities }: { cities: CitySummary[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cities.map(({ city, count, photo }) => (
        <Link key={city} href={`/appartements?city=${encodeURIComponent(city)}`}
          className="group relative isolate flex min-h-48 items-end overflow-hidden rounded-2xl bg-ink-900 p-5 text-white sm:min-h-56">
          <Image src={cityImage(city, photo)} alt="" fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="-z-20 object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/45 to-transparent" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 break-words font-display text-2xl font-semibold"><MapPin size={17} className="shrink-0 text-canal-200" aria-hidden />{city}</span>
            <span className="mt-1 block text-sm">{count} {count === 1 ? 'vivienda publicada' : 'viviendas publicadas'}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
        </Link>
      ))}
    </div>
  );
}
