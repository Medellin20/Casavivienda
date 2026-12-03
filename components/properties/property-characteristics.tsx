import {
  ArrowUpDown, Bath, BedDouble, Building2, CalendarClock, Clock3, Droplet, Gauge,
  House, Layers, Leaf, Ruler, Sofa, Tag, Wrench,
} from 'lucide-react';
import type { Property } from '@/types/database';
import { EnergyBadge } from './energy-badge';
import { propertyOptions } from '@/lib/validations/property';
import { formatSurface } from '@/lib/utils/format';

export function PropertyHighlights({ property }: { property: Property }) {
  const fields = [
    { label: 'Chambres', value: property.bedrooms, icon: BedDouble },
    { label: 'Salles de bain', value: property.bathrooms, icon: Bath },
    { label: 'Surface', value: property.surface === null ? null : formatSurface(property.surface), icon: Ruler },
    { label: 'Étage', value: property.floor, icon: Layers },
  ].filter(({ value }) => value !== null);
  if (!fields.length) return null;
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-3 border-b border-ink-100 pb-4">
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
  const type = propertyOptions.property_type.find(([value]) => value === property.property_type)?.[1];
  const fields = [
    { label: 'Transaction', value: property.transaction_type, icon: Tag },
    { label: 'Type de bien', value: type ?? property.property_type, icon: House },
    { label: 'Disponibilité', value: property.availability, icon: CalendarClock },
    { label: 'Type de location', value: property.rental_type, icon: Clock3 },
    { label: 'Eau chaude', value: property.hot_water, icon: Droplet },
    { label: 'État du bien', value: property.condition, icon: Wrench },
    { label: 'Âge du bâtiment', value: property.building_age, icon: Building2 },
    { label: 'Ascenseur', value: property.elevator ? 'Oui' : null, icon: ArrowUpDown },
    { label: 'Meublé', value: property.furnished ? 'Oui' : null, icon: Sofa },
    { label: 'Classe énergétique', value: property.energy_class && <EnergyBadge grade={property.energy_class} />, icon: Gauge },
    { label: 'Émissions', value: property.emissions === null ? null : `${property.emissions} kg CO₂/m²/an`, icon: Leaf },
  ].filter(({ value }) => value !== null && value !== '');
  if (!fields.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-lg font-bold">Caractéristiques</h2>
      <dl className="grid grid-cols-2 gap-2 sm:gap-3">
        {fields.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-xl border border-ink-100 p-3 sm:flex-row sm:gap-2.5">
            <Icon size={19} aria-hidden className="shrink-0 text-canal-700" />
            <div className="min-w-0 break-words text-sm"><dt className="text-ink-600">{label}</dt><dd className="font-semibold">{value}</dd></div>
          </div>
        ))}
      </dl>
    </section>
  );
}
