import {
  ArrowUpDown, Bath, BedDouble, Building, CalendarDays, Cloud, Compass,
  Droplets, FileText, Flame, House, Hourglass, Leaf, Ruler, Sofa, Wrench,
  type LucideIcon,
} from 'lucide-react';
import { PROPERTY_STATUS_LABELS, PROPERTY_TYPES } from '@/lib/utils/constants';
import { formatDate, formatSurface } from '@/lib/utils/format';
import { spanishLabel } from '@/lib/utils/spanish-display';
import type { Property } from '@/types/database';

function formatFloor(floor: number | null) {
  if (floor == null) return '—';
  if (floor === 0) return 'Planta baja';
  if (floor < 0) return `Sótano ${Math.abs(floor)}`;
  return `${floor}.ª planta`;
}

export function PropertyHighlights({ property }: { property: Property }) {
  const highlights = [
    { icon: BedDouble, text: `${property.bedrooms} hab.`, label: `${property.bedrooms} habitaciones` },
    { icon: Bath, text: `${property.bathrooms} ${property.bathrooms === 1 ? 'baño' : 'baños'}` },
    { icon: Ruler, text: formatSurface(property.surface_m2) },
    { icon: Building, text: property.floor == null ? 'Planta —' : formatFloor(property.floor) },
  ];

  return (
    <ul aria-label="Resumen de la vivienda" className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-ink-100 bg-white p-4 sm:grid-cols-4">
      {highlights.map(({ icon: Icon, text, label }) => (
        <li key={text} className="flex flex-col items-center gap-2 text-center text-sm font-semibold text-ink-900">
          <Icon aria-hidden="true" className="h-7 w-7 text-canal-700" />
          {label ? <><span aria-hidden="true">{text}</span><span className="sr-only">{label}</span></> : text}
        </li>
      ))}
    </ul>
  );
}

function Characteristic({ icon: Icon, label, children }: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-w-0 pl-10 text-sm">
      <Icon aria-hidden="true" className="absolute left-0 top-0.5 h-6 w-6 text-canal-700" />
      <dt className="text-ink-500">{label}</dt>
      <dd className="mt-0.5 break-words font-semibold text-ink-900">{children}</dd>
    </div>
  );
}

const ratingColors: Record<string, string> = {
  A: 'bg-green-700 text-white',
  B: 'bg-green-600 text-white',
  C: 'bg-lime-300 text-ink-950',
  D: 'bg-yellow-300 text-ink-950',
  E: 'bg-amber-400 text-ink-950',
  F: 'bg-orange-600 text-white',
  G: 'bg-red-700 text-white',
};

function EnergyRating({ rating, amount, unit }: {
  rating: string | null;
  amount: number | null;
  unit: string;
}) {
  if (!rating && amount == null) return <>—</>;

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {rating && (
        <span className={`rounded-sm px-2 py-0.5 font-bold ${ratingColors[rating] ?? 'bg-sand-200 text-ink-900'}`}>
          <span className="sr-only">Clase </span>{rating}
        </span>
      )}
      {amount != null && <span>{amount.toLocaleString('es-ES')} {unit}</span>}
    </span>
  );
}

export function PropertyCharacteristics({ property }: { property: Property }) {
  const type = property.property_type === 'appartement'
    ? 'Piso'
    : PROPERTY_TYPES.find(({ value }) => value === property.property_type)?.label ?? '—';
  const availability = property.status === 'available'
    ? property.availability_details || (property.available_from ? formatDate(property.available_from) : 'Consultar')
    : PROPERTY_STATUS_LABELS[property.status].label;
  const age = property.building_age || (property.construction_year ? `Construido en ${property.construction_year}` : '—');

  return (
    <section className="mt-10" aria-labelledby="property-characteristics">
      <h2 id="property-characteristics" className="text-lg font-bold text-ink-900">Características</h2>
      <dl className="mt-5 grid gap-x-4 gap-y-5 min-[420px]:grid-cols-2 md:grid-cols-3">
        <Characteristic icon={House} label="Tipo de inmueble">{type}</Characteristic>
        <Characteristic icon={CalendarDays} label="Disponibilidad">{availability}</Characteristic>
        <Characteristic icon={FileText} label="Tipo de alquiler">{property.rental_type || spanishLabel(property.contract_type)}</Characteristic>
        <Characteristic icon={Compass} label="Orientación">{property.orientation || '—'}</Characteristic>
        <Characteristic icon={Droplets} label="Agua caliente">{property.hot_water || '—'}</Characteristic>
        <Characteristic icon={Flame} label="Calefacción">{property.heating || '—'}</Characteristic>
        <Characteristic icon={Wrench} label="Estado">{spanishLabel(property.maintenance_condition)}</Characteristic>
        <Characteristic icon={Hourglass} label="Antigüedad">{age}</Characteristic>
        <Characteristic icon={Building} label="Planta">{formatFloor(property.floor)}</Characteristic>
        <Characteristic icon={ArrowUpDown} label="Ascensor">{property.has_elevator ? 'Sí' : 'No'}</Characteristic>
        <Characteristic icon={Sofa} label="Amueblado">{property.is_furnished ? 'Sí' : 'No'}</Characteristic>
        <Characteristic icon={Leaf} label="Energía">
          <EnergyRating rating={property.energy_label} amount={property.energy_consumption} unit="kWh/m² al año" />
        </Characteristic>
        <Characteristic icon={Cloud} label="Emisiones">
          <EnergyRating rating={property.emissions_label} amount={property.emissions_amount} unit="kg de CO₂/m² al año" />
        </Characteristic>
      </dl>
    </section>
  );
}
