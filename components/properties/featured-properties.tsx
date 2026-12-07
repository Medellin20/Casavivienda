import Image from 'next/image';
import Link from 'next/link';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  MapPin,
  Ruler,
  Sparkles,
} from 'lucide-react';
import type { PropertyType, PropertyWithRelations } from '@/types/database';
import { SectionHeading } from '@/components/ui/section-heading';
import { formatPrice, formatSurface } from '@/lib/utils/format';
import { propertyOptionLabel } from '@/lib/validations/property';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  appartement: 'Apartamento',
  studio: 'Estudio',
  maison: 'Casa',
  chambre: 'Habitación',
  loft: 'Loft',
  duplex: 'Dúplex',
  villa: 'Villa',
  terrain: 'Terreno',
};

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

function getAvailability(property: PropertyWithRelations) {
  if (property.status === 'reserved') return 'Reservado';
  if (property.status === 'rented') return 'Alquilado';
  if (property.status !== 'available') return 'Disponibilidad previa solicitud';

  if (property.available_from) {
    const today = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Madrid',
    }).format(new Date());
    if (property.available_from > today) {
      return `Disponible a partir del ${dateFormatter.format(new Date(`${property.available_from}T12:00:00`))}`;
    }
  }

  return property.availability === 'Immédiate' ? 'Disponible inmediatamente' : propertyOptionLabel('availability', property.availability);
}

export function FeaturedProperties({
  properties,
}: {
  properties: PropertyWithRelations[];
}) {
  return (
    <section className="border-y border-ink-100 bg-white py-16 sm:py-20">
      <div className="container-app">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <SectionHeading title="Apartamentos en alquiler" />
          <Link
            href="/appartements"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:bg-sand-100"
          >
            Todos los apartamentos
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {properties.length > 0 ? (
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => {
              const availability = getAvailability(property);
              const primaryImage =
                property.property_photos.find((image) => image.is_main) ??
                property.property_photos[0];

              return (
                <article
                  key={property.id}
                  className="group min-w-0 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted"
                >
                  <Link
                    href={`/appartements/${property.slug}`}
                    className="relative block aspect-[4/3] overflow-hidden bg-sand-200"
                    aria-label={property.title || 'Ver vivienda'}
                  >
                    {primaryImage ? (
                      <Image
                        src={primaryImage.url}
                        alt={primaryImage.alt_text || property.title || ''}
                        fill
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-ink-300">
                        <Building2 className="h-10 w-10" aria-hidden="true" />
                      </div>
                    )}
                    {property.is_featured && (
                      <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink-800 shadow-soft">
                        <Sparkles className="h-3.5 w-3.5 text-brick-500" aria-hidden="true" />
                        Destacado
                      </span>
                    )}
                    {availability && <span className="absolute bottom-4 left-4 rounded-full bg-ink-950/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                      {availability}
                    </span>}
                  </Link>

                  <div className="p-5">
                    {(property.district || property.city) && (
                      <p className="flex items-center gap-1.5 text-sm font-medium text-canal-700">
                        <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="truncate">{[property.district, property.city].filter(Boolean).join(', ')}</span>
                      </p>
                    )}
                    {property.title && (
                      <Link href={`/appartements/${property.slug}`} className="mt-2 block">
                        <h3 className="truncate text-lg font-bold text-ink-900 transition-colors group-hover:text-canal-700">{property.title}</h3>
                      </Link>
                    )}

                    {(property.property_type || property.surface !== null) && (
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-500">
                        {property.property_type && <span>{PROPERTY_TYPE_LABELS[property.property_type]}</span>}
                        {property.surface !== null && (
                          <span className="inline-flex items-center gap-1.5">
                            <Ruler className="h-4 w-4 text-ink-400" aria-hidden />
                            {formatSurface(property.surface)}
                          </span>
                        )}
                      </div>
                    )}

                    {(property.price !== null || property.price_period) && (
                      <p className="mt-4 border-t border-ink-100 pt-4">
                        {property.price !== null && <span className="text-xl font-extrabold text-ink-900">{formatPrice(property.price)}</span>}
                        {property.price_period && <span className="ml-1 text-sm text-ink-500">{propertyOptionLabel('price_period', property.price_period)}</span>}
                      </p>
                    )}

                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Link
                        href={`/appartements/${property.slug}`}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink-700 px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-ink-800"
                      >
                        Ver apartamento
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                      {getMonthlyReservationFee(property) !== null && (
                        <Link
                          href={`/appartements/${property.slug}/reserva`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-canal-200 bg-canal-50 px-3 py-2 text-center text-sm font-semibold text-canal-800 transition-colors hover:bg-canal-100"
                        >
                          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Solicitar una reserva
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-9 rounded-2xl border border-dashed border-ink-200 bg-sand-50 p-6 text-center text-ink-500">
            Todavía no hay apartamentos publicados.
          </p>
        )}
      </div>
    </section>
  );
}
