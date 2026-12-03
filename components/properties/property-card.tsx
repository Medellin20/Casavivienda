import Image from 'next/image';
import Link from 'next/link';
import { BedDouble, Bath, Ruler, MapPin } from 'lucide-react';
import type { PropertyWithRelations } from '@/types/database';
import { Badge, StatusDot } from '@/components/ui/badge';
import { FavoriteButton } from '@/components/properties/favorite-button';
import { PROPERTY_STATUS_LABELS } from '@/lib/utils/constants';
import { formatDate, formatPrice, formatSurface } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { propertyOptionLabel } from '@/lib/validations/property';

function isNew(createdAt: string) {
  const days = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24);
  return days <= 14;
}

export function PropertyCard({ property }: { property: PropertyWithRelations }) {
  const primaryImage =
    property.property_photos.find((img) => img.is_main) ?? property.property_photos[0];
  const statusMeta = PROPERTY_STATUS_LABELS[property.status];
  const availableNow =
    property.availability === 'Immédiate' || (property.available_from && new Date(property.available_from) <= new Date());

  return (
    <Link
      href={`/appartements/${property.slug}`}
      aria-label={property.title || 'Ver vivienda'}
      className="group block overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-ink-100">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={primaryImage.alt_text || property.title || ''}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-300">No hay fotos</div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {isNew(property.created_at) && <Badge variant="new">Nuevo</Badge>}
          {availableNow && property.status === 'available' && (
            <Badge variant="available">Disponible inmediatamente</Badge>
          )}
        </div>

        <FavoriteButton propertyId={property.id} className="absolute right-3 top-3" />

        <div className="absolute bottom-3 left-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink-700 shadow-soft backdrop-blur-sm">
            <StatusDot colorClass={statusMeta.colorClass} />
            {statusMeta.label}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {(property.district || property.city) && (
          <div className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-canal-600">
            <MapPin className="h-3.5 w-3.5" />
            {[property.district, property.city].filter(Boolean).join(', ')}
          </div>
        )}

        {property.title && <h3 className="mt-1.5 truncate text-base font-bold text-ink-900 sm:text-lg">{property.title}</h3>}

        {(property.price !== null || property.price_period) && (
          <div className="mt-2 flex items-baseline gap-1">
            {property.price !== null && <span className="text-xl font-extrabold text-ink-900">{formatPrice(property.price)}</span>}
            {property.price_period && <span className="text-sm text-ink-500">{propertyOptionLabel('price_period', property.price_period)}</span>}
          </div>
        )}

        {[property.bedrooms, property.bathrooms, property.surface].some((value) => value !== null) && (
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-ink-100 pt-3 text-sm text-ink-500">
            {property.bedrooms !== null && <span className="flex items-center gap-1.5"><BedDouble size={16} />{property.bedrooms}</span>}
            {property.bathrooms !== null && <span className="flex items-center gap-1.5"><Bath size={16} />{property.bathrooms}</span>}
            {property.surface !== null && <span className="flex items-center gap-1.5"><Ruler size={16} />{formatSurface(property.surface)}</span>}
          </div>
        )}

        {property.available_from && (
          <p className={cn('mt-2.5 text-xs text-ink-400')}>
            Disponible a partir del {formatDate(property.available_from)}
          </p>
        )}
      </div>
    </Link>
  );
}
