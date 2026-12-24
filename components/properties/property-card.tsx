import { PropertyTitle } from '@/components/properties/property-title';
import Image from 'next/image';
import { PropertyWatermark } from '@/components/properties/property-watermark';
import Link from 'next/link';
import { ArrowUpRight, Bath, BedDouble, Building2, MapPin, Ruler } from 'lucide-react';
import type { PropertyWithRelations } from '@/types/database';
import { StatusDot } from '@/components/ui/badge';
import { FavoriteButton } from '@/components/properties/favorite-button';
import { PROPERTY_STATUS_LABELS } from '@/lib/utils/constants';
import { formatPrice, formatSurface } from '@/lib/utils/format';
import { getPropertyAvailability } from '@/lib/utils/property-availability';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import { propertyOptionLabel } from '@/lib/validations/property';

export function PropertyCard({ property, showBooking = false }: { property: PropertyWithRelations; showBooking?: boolean }) {
  const image = property.property_photos.find(({ is_main }) => is_main) ?? property.property_photos[0];
  const status = PROPERTY_STATUS_LABELS[property.status];
  const href = `/appartements/${property.slug}`;
  const location = [property.district, property.city].filter(Boolean).join(', ');
  const title = property.title || 'Vivienda en España';
  const availability = getPropertyAvailability(property);

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft transition-shadow hover:shadow-card">
      <Link href={href} aria-label={`Ver ${title}`} className="relative block aspect-[4/3] overflow-hidden bg-sand-200">
        {image ? (
          <Image src={image.url} alt={image.alt_text || title} fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.035]" />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-ink-600">
            <Building2 size={28} aria-hidden /> Sin fotos publicadas
          </span>
        )}
        {image && <PropertyWatermark />}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-ink-800">
          <StatusDot colorClass={status.colorClass} /> {status.label}
        </span>
      </Link>
      <FavoriteButton propertyId={property.id} className="absolute right-3 top-3" />
      <div className="flex flex-1 flex-col p-5">
        {location && <p className="flex items-center gap-1.5 text-xs font-bold text-canal-700"><MapPin size={14} className="shrink-0" aria-hidden /> {location}</p>}
        <h3 className="mt-2">
          <Link href={href} className="flex items-start justify-between gap-2 hover:text-canal-700">
            <span className="min-w-0"><PropertyTitle title={title} /></span><ArrowUpRight size={19} className="mt-1 shrink-0" aria-hidden />
          </Link>
        </h3>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-600">
          {property.bedrooms !== null && <span className="inline-flex items-center gap-1.5"><BedDouble size={16} aria-hidden />{property.bedrooms} dorm.</span>}
          {property.bathrooms !== null && <span className="inline-flex items-center gap-1.5"><Bath size={16} aria-hidden />{property.bathrooms} {property.bathrooms === 1 ? 'baño' : 'baños'}</span>}
          {property.surface !== null && <span className="inline-flex items-center gap-1.5"><Ruler size={16} aria-hidden />{formatSurface(property.surface)}</span>}
          {property.property_type && <span>{propertyOptionLabel('property_type', property.property_type)}</span>}
        </div>
        {availability && <p className="mt-2 text-xs text-ink-600">{availability}</p>}
        <div className="mt-auto pt-4">
          {(property.price !== null || property.price_period) && <div className="flex flex-wrap items-baseline gap-x-1.5 border-t border-ink-100 pt-3">
            {property.price !== null && <strong className="text-lg">{formatPrice(property.price)}</strong>}
            {property.price_period && (
              <span className="text-xs text-ink-600">{propertyOptionLabel('price_period', property.price_period)}</span>
            )}
          </div>}
          {showBooking && property.status === 'available' && getMonthlyReservationFee(property) !== null && (
            <Link href={`${href}/reserva`} className="mt-3 inline-flex min-h-11 items-center rounded-full border border-ink-200 px-4 text-sm font-bold hover:bg-sand-100">
              Solicitar reserva
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
