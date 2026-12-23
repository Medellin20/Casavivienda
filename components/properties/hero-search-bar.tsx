'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, BedDouble, Building2, Wallet } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { PROPERTY_TYPES, SPANISH_CITIES } from '@/lib/utils/constants';
import { formatPrice } from '@/lib/utils/format';

const fields = [
  { name: 'city', label: 'Ciudad', placeholder: 'Todas las ciudades', icon: MapPin },
  { name: 'type', label: 'Tipo de vivienda', placeholder: 'Todos', icon: Building2 },
  { name: 'bedrooms', label: 'Dormitorios', placeholder: 'Cualquiera', icon: BedDouble },
  { name: 'minPrice', label: 'Precio mínimo', placeholder: 'Sin mínimo', icon: Wallet },
  { name: 'maxPrice', label: 'Precio máximo', placeholder: 'Sin máximo', icon: Wallet },
] as const;

export function HeroSearchBar({ cities }: { cities: string[] }) {
  const router = useRouter();
  const [error, setError] = useState('');

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value === 'string' && value) params.set(key, value);
    });
    if (params.has('maxPrice') && Number(params.get('minPrice')) > Number(params.get('maxPrice'))) {
      setError('El precio máximo debe ser igual o superior al mínimo.');
      return;
    }
    const query = params.toString();
    router.push(query ? `/appartements?${query}` : '/appartements');
  }

  const options = {
    city: [...new Set([...SPANISH_CITIES, ...cities])].sort((a, b) => a.localeCompare(b, 'es')).map((city) => ({ value: city, label: city })),
    type: PROPERTY_TYPES,
    bedrooms: [1, 2, 3, 4].map((count) => ({ value: String(count), label: `${count}+` })),
    minPrice: [500, 750, 1000, 1250, 1500, 2000].map((price) => ({ value: String(price), label: formatPrice(price) })),
    maxPrice: [1000, 1500, 2000, 2500, 3000, 4000, 5000].map((price) => ({ value: String(price), label: formatPrice(price) })),
  };

  return (
    <form action="/appartements" onSubmit={search} onChange={() => error && setError('')}
      aria-label="Buscar viviendas" className="rounded-2xl border border-sand-200 bg-white p-3 shadow-lifted sm:p-5">
      <div className="grid grid-cols-2 items-end gap-x-2 gap-y-3 sm:gap-3 sm:grid-cols-3 lg:grid-cols-[1.3fr_1.2fr_0.9fr_1fr_1fr_auto]">
        {fields.map(({ name, label, placeholder, icon: Icon }) => (
          <div key={name} className={name === 'city' ? 'col-span-2 min-w-0 sm:col-span-1' : 'min-w-0'}>
            <label htmlFor={`hero-${name}`} className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-ink-900">
              <Icon size={15} className="shrink-0 text-canal-600" aria-hidden />{label}
            </label>
            <Select name={name} id={`hero-${name}`} className="h-11 bg-sand-100 pl-2 pr-7 text-[13px] sm:pl-3.5 sm:pr-9 sm:text-sm"
              aria-invalid={name === 'maxPrice' && Boolean(error)} aria-describedby={name === 'maxPrice' && error ? 'hero-price-error' : undefined}>
              <option value="">{placeholder}</option>
              {options[name].map(({ value, label: optionLabel }) => <option key={value} value={value}>{optionLabel}</option>)}
            </Select>
          </div>
        ))}
        <button type="submit" className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-ink-900 px-5 text-sm font-extrabold text-white transition-colors hover:bg-ink-700 sm:col-span-1">
          <Search size={17} aria-hidden /> Buscar
        </button>
      </div>
      {error && <p id="hero-price-error" role="alert" className="mt-3 text-sm text-brick-600">{error}</p>}
    </form>
  );
}
