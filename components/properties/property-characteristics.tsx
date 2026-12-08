import {
  ArrowUpDown, Bath, BedDouble, Building2, CalendarClock, Clock3, Droplet, Gauge,
  House, Layers, Leaf, Ruler, Sofa, Tag, Wrench,
} from 'lucide-react';
import type { Property } from '@/types/database';
import { EnergyBadge } from './energy-badge';
import { propertyOptionLabel } from '@/lib/validations/property';
import { spanishLabel } from '@/lib/utils/spanish-display';
import { getPropertyAvailability } from '@/lib/utils/property-availability';
import { formatSurface } from '@/lib/utils/format';

export function PropertyHighlights({ property }: { property: Property }) {
  const fields = [
    { label: 'Dormitorios', value: property.bedrooms, icon: BedDouble },
    { label: 'Baños', value: property.bathrooms, icon: Bath },
    { label: 'Superficie', value: property.surface === null ? null : formatSurface(property.surface), icon: Ruler },
    { label: 'Planta', value: property.floor, icon: Layers },
  ].filter(({ value }) => value !== null);
  if (!fields.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-ink-100 bg-white p-4 sm:grid-cols-4 sm:p-5">
      {fields.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex items-center gap-2 text-sm">
          <Icon size={20} aria-hidden className="text-canal-700" />
          <div><dt className="text-ink-600">{label}</dt><dd className="font-semibold">{value}</dd></div>
        </div>
      ))}
    </dl>
  );
}

export function PropertyCharacteristics({ property }: { property: Property }) {
  const type = propertyOptionLabel('property_type', property.property_type);
  const fields = [
    { label: 'Operación', value: propertyOptionLabel('transaction_type', property.transaction_type), icon: Tag },
    { label: 'Tipo de inmueble', value: type && spanishLabel(type), icon: House },
    { label: 'Disponibilidad', value: getPropertyAvailability(property), icon: CalendarClock },
    { label: 'Tipo de alquiler', value: propertyOptionLabel('rental_type', property.rental_type), icon: Clock3 },
    { label: 'Agua caliente', value: propertyOptionLabel('hot_water', property.hot_water), icon: Droplet },
    { label: 'Estado del inmueble', value: propertyOptionLabel('condition', property.condition), icon: Wrench },
    { label: 'Antigüedad del edificio', value: propertyOptionLabel('building_age', property.building_age), icon: Building2 },
    { label: 'Ascensor', value: property.elevator === null ? null : property.elevator ? 'Sí' : 'No', icon: ArrowUpDown },
    { label: 'Amueblado', value: property.furnished === null ? null : property.furnished ? 'Sí' : 'No', icon: Sofa },
    { label: 'Clase energética', value: property.energy_class && <EnergyBadge grade={property.energy_class} />, icon: Gauge },
    { label: 'Emisiones', value: property.emissions === null ? null : `${property.emissions.toLocaleString('es-ES', { maximumFractionDigits: 20 })} kg CO₂/m²/año`, icon: Leaf },
  ].filter(({ value }) => value !== null && value !== '');
  if (!fields.length) return null;
  return (
    <section className="border-t border-ink-100 pt-7">
      <h2 className="mb-4 font-display text-2xl font-semibold">Características</h2>
      <dl className="grid grid-cols-2 gap-2 sm:gap-3">
        {fields.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-xl border border-ink-100 bg-white p-3 sm:flex-row sm:gap-2.5">
            <Icon size={19} aria-hidden className="shrink-0 text-canal-700" />
            <div className="min-w-0 break-words text-sm"><dt className="text-ink-600">{label}</dt><dd className="font-semibold">{value}</dd></div>
          </div>
        ))}
      </dl>
    </section>
  );
}
