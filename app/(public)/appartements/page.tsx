import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { MapPin, ArrowRight } from 'lucide-react';
import { PropertyGrid } from '@/components/properties/property-grid';
import { PropertyFilters } from '@/components/properties/property-filters';
import { Pagination } from '@/components/properties/pagination';
import { getAvailableCities, getAvailableCityCounts, getPublishedProperties } from '@/lib/data/properties';
import type { PropertyFilters as Filters } from '@/types';

export const revalidate = 30;

export const metadata: Metadata = {
  title: 'Alquiler de apartamentos en España',
  description: 'Explora el catálogo de viviendas en alquiler en España y filtra por ciudad, precio, dormitorios y tipo de vivienda.',
  alternates: { canonical: '/appartements' },
};

const cityImages: Record<string, string> = {
  Madrid: 'madrid', Barcelona: 'barcelona', Valencia: 'valencia', Sevilla: 'sevilla', Málaga: 'malaga', Alicante: 'alicante',
};

interface PageProps {
  searchParams: {
    city?: string;
    minPrice?: string;
    maxPrice?: string;
    bedrooms?: string;
    type?: string;
    sort?: string;
    page?: string;
  };
}

export default async function AppartementsPage({ searchParams }: PageProps) {
  if (!Object.values(searchParams).some(Boolean)) {
    const cities = await getAvailableCityCounts();
    return (
      <div className="container-app py-10 sm:py-14">
        <div className="mb-8">
          <h1 className="text-display-sm font-extrabold text-ink-900 sm:text-display-md">Viviendas en España</h1>
          <p className="mt-2 max-w-2xl text-ink-500">Elige una ciudad para explorar los anuncios publicados.</p>
        </div>
        {cities.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cities.map(({ city, count }) => (
              <Link key={city} href={`/appartements?city=${encodeURIComponent(city)}`}
                className="group relative isolate flex min-h-48 items-end overflow-hidden rounded-2xl bg-ink-900 p-5 text-white sm:min-h-56">
                {Object.prototype.hasOwnProperty.call(cityImages, city) && (
                  <Image src={`/cities/${cityImages[city]}.webp`} alt="" fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                    className="-z-20 object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
                )}
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/45 to-transparent" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 break-words font-display text-2xl font-semibold"><MapPin size={17} className="shrink-0 text-canal-200" aria-hidden />{city}</span>
                  <span className="mt-1 block text-sm">{count} {count === 1 ? 'vivienda publicada' : 'viviendas publicadas'}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
              </Link>
            ))}
          </div>
        ) : <p className="rounded-2xl bg-sand-100 p-6 text-ink-500">Todavía no hay viviendas publicadas.</p>}
      </div>
    );
  }

  const requestedPage = searchParams.page === undefined ? 1 : Number(searchParams.page);
  const normalizedPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const filters: Filters = {
    city: searchParams.city,
    minPrice: searchParams.minPrice ? Number(searchParams.minPrice) : undefined,
    maxPrice: searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined,
    bedrooms: searchParams.bedrooms ? Number(searchParams.bedrooms) : undefined,
    propertyType: searchParams.type,
    sort: (searchParams.sort as Filters['sort']) || 'recent',
    page: normalizedPage,
  };

  const [{ properties, total, page, pageSize }, cities] = await Promise.all([
    getPublishedProperties(filters),
    getAvailableCities(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (requestedPage !== normalizedPage || normalizedPage > totalPages) {
    const params = new URLSearchParams();
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value && key !== 'page') params.set(key, value);
    });

    const targetPage = requestedPage !== normalizedPage ? 1 : totalPages;
    if (targetPage > 1) params.set('page', String(targetPage));

    const query = params.toString();
    redirect(`/appartements${query ? `?${query}` : ''}`);
  }

  return (
    <div className="container-app py-10 sm:py-14">
      <div className="mb-8">
        <h1 className="text-display-sm font-extrabold text-ink-900 sm:text-display-md">
          {filters.city ? `Viviendas en ${filters.city}` : 'Apartamentos en España'}
        </h1>
        <p className="mt-2 max-w-2xl text-ink-500">
          Consulta los anuncios que coinciden con tu búsqueda.
        </p>
      </div>

      <Link href="/appartements" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-canal-700 hover:underline">← Elegir otra ciudad</Link>
      <PropertyFilters resultCount={total} cities={cities} />
      <PropertyGrid properties={properties} />
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        basePath="/appartements"
        searchParams={searchParams}
      />
    </div>
  );
}
