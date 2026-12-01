import { spanishLabel } from '@/lib/utils/spanish-display';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { getPropertyBySlug, getSimilarProperties } from '@/lib/data/properties';
import { PropertyCharacteristics, PropertyHighlights } from '@/components/properties/property-characteristics';
import { PropertyGallery } from '@/components/properties/property-gallery';
import { AmenityIcon } from '@/components/properties/amenity-icon';
import { FavoriteButton } from '@/components/properties/favorite-button';
import { ShareButton } from '@/components/properties/share-button';
import { PropertyCard } from '@/components/properties/property-card';
import { Badge, StatusDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FadeIn } from '@/components/ui/fade-in';
import { PROPERTY_STATUS_LABELS } from '@/lib/utils/constants';
import { formatPrice } from '@/lib/utils/format';
import { generatePropertyDescriptionFromProperty } from '@/lib/utils/property-description';

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const property = await getPropertyBySlug(params.slug);
  if (!property) return { title: 'Vivienda no encontrada' };
  const description = generatePropertyDescriptionFromProperty(property);

  const primaryImage = property.property_images.find((i) => i.is_primary) ?? property.property_images[0];

  return {
    title: `${property.title} — ${property.city}`,
    description: description.slice(0, 155),
    openGraph: {
      title: property.title,
      description: description.slice(0, 155),
      images: primaryImage ? [{ url: primaryImage.url }] : undefined,
    },
    alternates: {
      canonical: `/appartements/${property.slug}`,
    },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const property = await getPropertyBySlug(params.slug);
  if (!property) notFound();

  const description = generatePropertyDescriptionFromProperty(
    property,
    property.amenities.map((amenity) => spanishLabel(amenity.label_fr))
  );
  const similar = await getSimilarProperties(property, 3);
  const statusMeta = PROPERTY_STATUS_LABELS[property.status];
  const isBookable = property.status === 'available';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Apartment',
    name: property.title,
    description,
    numberOfRooms: property.rooms ?? property.bedrooms,
    floorSize: { '@type': 'QuantitativeValue', value: property.surface_m2, unitCode: 'MTK' },
    address: { '@type': 'PostalAddress', addressLocality: property.city, addressCountry: 'ES' },
    offers: {
      '@type': 'Offer',
      price: property.monthly_price,
      priceCurrency: 'EUR',
      availability: isBookable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="container-app py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="mb-5 flex items-center gap-1.5 text-sm text-ink-400">
        <Link href="/" className="hover:text-ink-700">Inicio</Link>
        <span>/</span>
        <Link href="/appartements" className="hover:text-ink-700">Nuestras viviendas</Link>
        <span>/</span>
        <span className="truncate text-ink-600">{property.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FadeIn>
            <PropertyGallery images={property.property_images} title={property.title} />
          </FadeIn>

          <FadeIn delay={0.05} className="mt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-200 px-2.5 py-1 text-xs font-semibold text-ink-700">
                    <StatusDot colorClass={statusMeta.colorClass} />
                    {statusMeta.label}
                  </span>
                  <Badge variant="outline">{property.neighborhood ?? property.city}</Badge>
                </div>
                <h1 className="mt-2 text-display-sm font-extrabold text-ink-900 sm:text-display-md">
                  {property.title}
                </h1>
                <p className="mt-1 text-ink-500">
                  {property.neighborhood ? `${property.neighborhood}, ` : ''}
                  {property.city}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ShareButton title={property.title} />
                <FavoriteButton
                  propertyId={property.id}
                  className="static flex h-10 w-10 shadow-none ring-1 ring-inset ring-ink-200"
                />
              </div>
            </div>

            <PropertyHighlights property={property} />

            <div className="mt-10">
              <h2 className="text-lg font-bold text-ink-900">Descripción</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-600">
                {description}
              </p>
            </div>

            <PropertyCharacteristics property={property} />

            <dl aria-label="Condiciones del alquiler" className="mt-5 grid gap-3 border-t border-ink-100 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-500">Depósito de garantía</dt>
                <dd className="font-semibold text-ink-900">{formatPrice(property.deposit_amount)}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Duración mínima del alquiler</dt>
                <dd className="font-semibold text-ink-900">{property.minimum_stay_months ?? 12} meses</dd>
              </div>
            </dl>

            {property.amenities.length > 0 && (
              <div className="mt-10">
                <h2 className="text-lg font-bold text-ink-900">Equipo</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {property.amenities.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center gap-2.5 rounded-xl border border-ink-100 bg-white px-3.5 py-3 text-sm text-ink-600"
                    >
                      <AmenityIcon name={a.icon} className="h-4.5 w-4.5 text-canal-600" />
                      {spanishLabel(a.label_fr)}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </FadeIn>
        </div>

        {/* SIDEBAR STICKY — prix + CTA */}
        <div className="lg:col-span-1">
          <FadeIn delay={0.1} className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-ink-900">
                  {formatPrice(property.monthly_price)}
                </span>
                <span className="text-ink-400">/ mes</span>
              </div>
              {isBookable ? (
                <div className="mt-5 space-y-2.5">
                  <Link href={`/appartements/${property.slug}/visite`} className="block">
                    <Button className="w-full" size="lg">
                      <MessageCircle className="h-4.5 w-4.5" />
                      Ver opciones de visita y reserva
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="mt-5 rounded-xl bg-sand-100 p-4 text-sm text-ink-500">
                  Esta vivienda no se puede reservar por el momento.
                </div>
              )}


            </div>
          </FadeIn>
        </div>
      </div>

      {similar.length > 0 && (
        <div className="mt-16">
          <h2 className="text-lg font-bold text-ink-900">Viviendas similares</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
