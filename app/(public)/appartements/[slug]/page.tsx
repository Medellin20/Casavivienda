import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, FileText, MapPin } from 'lucide-react';
import { PropertyCharacteristics, PropertyHighlights } from '@/components/properties/property-characteristics';
import { PropertyDescription } from '@/components/properties/property-description';
import { PropertyGallery } from '@/components/properties/property-gallery';
import { PropertyLocation } from '@/components/properties/property-location';
import { PropertyFloorPlan } from '@/components/properties/property-floor-plan';
import { PropertyViewing } from '@/components/properties/property-viewing';
import { FavoriteButton } from '@/components/properties/favorite-button';
import { ShareButton } from '@/components/properties/share-button';
import { PropertyCard } from '@/components/properties/property-card';
import { StatusDot } from '@/components/ui/badge';
import { getPropertyBySlug, getSimilarProperties } from '@/lib/data/properties';
import { PROPERTY_STATUS_LABELS } from '@/lib/utils/constants';
import { formatPrice } from '@/lib/utils/format';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import { propertyOptionLabel } from '@/lib/validations/property';

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const property = await getPropertyBySlug(params.slug);
  if (!property) return { title: 'Vivienda no encontrada' };
  const description = property.description?.slice(0, 155);
  const title = [property.title, property.city].filter(Boolean).join(' — ');
  const primaryImage = property.property_photos.find((image) => image.is_main) ?? property.property_photos[0];
  return {
    title: title || 'Vivienda en España',
    description,
    openGraph: {
      type: 'website', locale: 'es_ES', siteName: 'Casavivienda', url: `/appartements/${property.slug}`,
      title: title || undefined, description, images: primaryImage ? [{ url: primaryImage.url }] : undefined,
    },
    alternates: { canonical: `/appartements/${property.slug}` },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const property = await getPropertyBySlug(params.slug);
  if (!property) notFound();

  const photos = [...property.property_photos].sort((a, b) => Number(b.is_main) - Number(a.is_main));
  const plans = photos.filter(({ alt_text }) => /^\s*(?:plano(?:\s|:|$)|floor\s*plan\b|plan d['’]étage\b)/iu.test(alt_text ?? ''));
  const similar = await getSimilarProperties(property, 3);
  const title = property.title || 'Vivienda en España';
  const location = [property.district, property.city].filter(Boolean).join(', ');
  const status = PROPERTY_STATUS_LABELS[property.status];
  const fee = property.status === 'available' ? getMonthlyReservationFee(property) : null;
  const path = `/appartements/${property.slug}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: title,
    description: property.description ?? undefined,
    image: photos.length ? photos.map(({ url }) => url) : undefined,
    offers: property.price === null ? undefined : { '@type': 'Offer', price: property.price, priceCurrency: 'EUR' },
  };

  return (
    <div className="container-app py-6 sm:py-10">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <nav aria-label="Ruta de navegación">
        <Link href="/appartements" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-canal-700 hover:underline">
          <ArrowLeft size={16} aria-hidden /> Volver a las viviendas
        </Link>
      </nav>

      <header className="mb-5 mt-2 flex flex-wrap items-end justify-between gap-4 sm:mb-7">
        <div className="min-w-0">
          {location && <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-canal-700"><MapPin size={17} aria-hidden />{location}</p>}
          <h1 className="break-words text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-tight tracking-tight">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <ShareButton title={title} />
          <FavoriteButton propertyId={property.id} className="static flex h-11 w-11 shadow-none ring-1 ring-inset ring-ink-200" />
        </div>
      </header>

      {photos.length > 0 && <PropertyGallery images={photos} title={title} />}

      <div className="mt-6 grid min-w-0 items-start gap-7 sm:mt-9 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.48fr)] lg:gap-12">
        <aside className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card sm:p-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
          <p className="inline-flex items-center gap-2 rounded-full bg-sand-100 px-3 py-1.5 text-xs font-extrabold"><StatusDot colorClass={status.colorClass} />{status.label}</p>
          <p className="mt-4 flex flex-wrap items-baseline gap-2">
            <strong className="font-display text-3xl font-semibold">{property.price === null ? 'Precio a consultar' : formatPrice(property.price)}</strong>
            {property.price !== null && property.price_period && <span className="text-sm text-ink-600">{propertyOptionLabel('price_period', property.price_period)}</span>}
          </p>
          {(fee !== null || property.service_charges !== null || property.deposit_amount !== null) && (
            <dl className="mt-4 space-y-2 border-y border-ink-100 py-4 text-sm">
              {fee !== null && (
                <div className="flex flex-wrap justify-between gap-1">
                  <dt className="font-bold">Gastos de reserva</dt><dd className="font-extrabold">{formatPrice(fee)}</dd>
                </div>
              )}
              {property.service_charges !== null && (
                <div className="flex flex-wrap justify-between gap-1"><dt>Gastos mensuales</dt><dd className="font-bold">{formatPrice(property.service_charges)}</dd></div>
              )}
              {property.deposit_amount !== null && (
                <div className="flex flex-wrap justify-between gap-1"><dt>Depósito de garantía</dt><dd className="font-bold">{formatPrice(property.deposit_amount)}</dd></div>
              )}
            </dl>
          )}
          {fee !== null && (
            <>
              <p className="mt-3 text-sm leading-relaxed text-ink-600">Enviar la solicitud es gratis. Los gastos de reserva equivalen a dos tercios del alquiler mensual y se abonan antes de la visita. El horario requiere confirmación.</p>
              <Link href="/conditions-generales" className="mt-2 inline-flex min-h-8 items-center text-sm font-bold text-canal-700 hover:underline">Condiciones de reserva</Link>
              <Link href="#solicitar-visita" className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-ink-900 px-4 text-center text-sm font-bold text-white hover:bg-ink-700">
                <CalendarDays size={17} aria-hidden /> Solicitar visita
              </Link>
              <Link href={`${path}/reserva`} className="mt-2 flex min-h-11 items-center justify-center rounded-xl border border-ink-200 px-3 text-center text-sm font-bold hover:bg-sand-100">Solicitar reserva</Link>
              <Link href={`${path}/reserver`} className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-ink-200 px-3 text-center text-sm font-bold hover:bg-sand-100">
                <FileText size={17} aria-hidden /> Enviar solicitud de alquiler
              </Link>
            </>
          )}
        </aside>

        <div className="min-w-0 space-y-7 lg:col-start-1 lg:row-start-1">
          <PropertyHighlights property={property} />
          {property.description && <PropertyDescription description={property.description} />}
          <PropertyCharacteristics property={property} />
          {plans.length > 0 && <PropertyFloorPlan plans={plans} />}
          <PropertyLocation property={property} />
          {fee !== null && <PropertyViewing propertyId={property.id} propertyTitle={title} reservationFee={fee} />}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-12 border-t border-ink-100 pt-8">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Viviendas similares</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => <PropertyCard key={item.id} property={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
