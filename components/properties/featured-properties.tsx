import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import type { PropertyWithRelations } from '@/types/database';
import { PropertyCard } from '@/components/properties/property-card';

export function FeaturedProperties({ properties }: { properties: PropertyWithRelations[] }) {
  return (
    <section id="viviendas" className="py-12 sm:py-20" aria-labelledby="featured-title">
      <div className="container-app">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 id="featured-title" className="text-display-sm sm:text-display-md">Viviendas en alquiler</h2>
            <p className="mt-3 text-sm text-ink-600">Consulta las características, el precio y la disponibilidad en cada anuncio.</p>
          </div>
          <Link href="/appartements" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-5 text-sm font-bold transition-colors hover:border-canal-400">
            Ver catálogo <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        {properties.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => <PropertyCard key={property.id} property={property} showBooking />)}
          </div>
        ) : (
          <div className="mt-8 flex items-center gap-4 rounded-2xl border border-sand-200 bg-white p-6 text-ink-600">
            <Building2 size={24} className="shrink-0 text-canal-600" aria-hidden />
            <p>Todavía no hay viviendas publicadas.</p>
          </div>
        )}
      </div>
    </section>
  );
}
