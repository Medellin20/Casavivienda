'use client';

import * as React from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { SlidersHorizontal } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { formatPrice } from '@/lib/utils/format';
import { PROPERTY_TYPES } from '@/lib/utils/constants';

interface FilterState {
  city: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  type: string;
  sort: string;
}

function readFilters(params: URLSearchParams): FilterState {
  return {
    city: params.get('city') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    bedrooms: params.get('bedrooms') ?? '',
    type: params.get('type') ?? '',
    sort: params.get('sort') ?? 'recent',
  };
}

export function PropertyFilters({ resultCount, cities }: { resultCount: number; cities: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [priceError, setPriceError] = React.useState(false);
  const [filters, setFilters] = React.useState<FilterState>(() => readFilters(searchParams));

  React.useEffect(() => {
    setFilters(readFilters(searchParams));
  }, [searchParams]);

  function apply(next: FilterState) {
    if (next.maxPrice && Number(next.minPrice) > Number(next.maxPrice)) {
      setPriceError(true);
      return;
    }
    setPriceError(false);
    const params = new URLSearchParams();
    if (next.city) params.set('city', next.city);
    if (next.minPrice) params.set('minPrice', next.minPrice);
    if (next.maxPrice) params.set('maxPrice', next.maxPrice);
    if (next.bedrooms) params.set('bedrooms', next.bedrooms);
    if (next.type) params.set('type', next.type);
    if (next.sort && next.sort !== 'recent') params.set('sort', next.sort);
    router.push(`${pathname}${params.toString() ? `?${params}` : ''}`);
    setDrawerOpen(false);
  }

  function update<K extends keyof FilterState>(key: K, value: string) {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setPriceError(false);
    if (key === 'sort') apply(next); // le tri s'applique immédiatement
  }

  function reset() {
    const cleared: FilterState = {
      city: '',
      minPrice: '',
      maxPrice: '',
      bedrooms: '',
      type: '',
      sort: 'recent',
    };
    setFilters(cleared);
    apply(cleared);
  }

  const activeCount = [
    filters.city,
    filters.minPrice,
    filters.maxPrice,
    filters.bedrooms,
    filters.type,
  ].filter(Boolean).length;

  const filterFields = (
    <div className="space-y-4">
      <div>
        <label htmlFor="filter-city" className="mb-1.5 block text-xs font-bold text-ink-700">Ciudad</label>
        <Select id="filter-city" value={filters.city} onChange={(e) => update('city', e.target.value)}>
          <option value="">Todas las ciudades</option>
          {[...new Set([...cities, ...(filters.city ? [filters.city] : [])])].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="filter-minPrice" className="mb-1.5 block text-xs font-bold text-ink-700">Precio mínimo</label>
          <Select id="filter-minPrice" value={filters.minPrice} onChange={(e) => update('minPrice', e.target.value)}>
            <option value="">—</option>
            {[500, 750, 1000, 1250, 1500, 2000].map((v) => (
              <option key={v} value={v}>
                {formatPrice(v)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="filter-maxPrice" className="mb-1.5 block text-xs font-bold text-ink-700">Precio máximo</label>
          <Select id="filter-maxPrice" value={filters.maxPrice} onChange={(e) => update('maxPrice', e.target.value)}>
            <option value="">—</option>
            {[1000, 1500, 2000, 2500, 3000, 4000, 5000].map((v) => (
              <option key={v} value={v}>
                {formatPrice(v)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <label htmlFor="filter-bedrooms" className="mb-1.5 block text-xs font-bold text-ink-700">Dormitorios mínimos</label>
        <Select id="filter-bedrooms" value={filters.bedrooms} onChange={(e) => update('bedrooms', e.target.value)}>
          <option value="">Cualquiera</option>
          {[1, 2, 3, 4].map((v) => (
            <option key={v} value={v}>
              {v}+
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label htmlFor="filter-type" className="mb-1.5 block text-xs font-bold text-ink-700">Tipo de vivienda</label>
        <Select id="filter-type" value={filters.type} onChange={(e) => update('type', e.target.value)}>
          <option value="">Todos los tipos</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Select>
      </div>

      {priceError && <p role="alert" className="text-sm text-brick-600">El precio máximo debe ser igual o superior al mínimo.</p>}
      <div className="flex gap-2 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={reset}>
          Restablecer
        </Button>
        <Button type="button" className="flex-1" onClick={() => apply(filters)}>
          Aplicar
        </Button>
      </div>
    </div>
  );

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-ink-500">
        <span className="font-semibold text-ink-900">{resultCount}</span>{' '}
        {resultCount !== 1 ? 'viviendas encontradas' : 'vivienda encontrada'}
      </p>

      <div className="flex w-full items-center gap-2 sm:w-auto">
        <Select
          aria-label="Ordenar viviendas"
          value={filters.sort}
          onChange={(e) => update('sort', e.target.value)}
          className="!h-11 min-w-0 flex-1 text-xs sm:w-auto sm:min-w-[9.5rem]"
        >
          <option value="recent">Más recientes</option>
          <option value="price_asc">Precio de menor a mayor</option>
          <option value="price_desc">Precio de mayor a menor</option>
          <option value="surface">Superficie</option>
        </Select>

        <Button type="button" variant="outline" onClick={() => setDrawerOpen(true)} className="shrink-0">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filtros
          {activeCount > 0 && (
            <span className="ml-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-ink-700 text-[10px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </Button>
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Filtrar viviendas">
        {filterFields}
      </Drawer>
    </div>
  );
}
