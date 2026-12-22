import type { Metadata } from 'next';
import Link from 'next/link';
import { CityGrid } from '@/components/properties/city-grid';
import { redirect } from 'next/navigation';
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
          <CityGrid cities={cities} />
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
