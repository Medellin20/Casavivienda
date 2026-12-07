import type { Metadata } from 'next';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, MessageCircle } from 'lucide-react';
import { getPropertyBySlug, getSimilarProperties } from '@/lib/data/properties';
import { PropertyCharacteristics, PropertyHighlights } from '@/components/properties/property-characteristics';
import { PropertyDescription } from '@/components/properties/property-description';
import { PropertyGallery } from '@/components/properties/property-gallery';
import { FavoriteButton } from '@/components/properties/favorite-button';
import { ShareButton } from '@/components/properties/share-button';
import { PropertyCard } from '@/components/properties/property-card';
import { formatPrice } from '@/lib/utils/format';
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
    title: title || undefined,
    description,
    openGraph: {
      title: title || undefined,
      description,
      images: primaryImage ? [{ url: primaryImage.url }] : undefined,
    },
    alternates: { canonical: `/appartements/${property.slug}` },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const property = await getPropertyBySlug(params.slug);
  if (!property) notFound();

  const photos = [...property.property_photos].sort((a, b) => Number(b.is_main) - Number(a.is_main));
  const similar = await getSimilarProperties(property, 3);
  const location = [
    ['Dirección', property.address], ['Barrio', property.district],
    ['Subbarrio', property.sub_district], ['Municipio', property.city],
  ].filter(([, value]) => Boolean(value));
  const bookable = property.status === 'available' && getMonthlyReservationFee(property) !== null;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title ?? undefined,
    description: property.description ?? undefined,
    image: photos.length ? photos.map(({ url }) => url) : undefined,
    offers: property.price === null ? undefined : { '@type': 'Offer', price: property.price, priceCurrency: 'EUR' },
  };

  return (
    <div className="container-app py-5 sm:py-10">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Ruta de navegación" className="mb-4 text-sm text-ink-600">
          <Link href="/" className="hover:underline">Inicio</Link>
          <span aria-hidden> / </span>
          <Link href="/appartements" className="hover:underline">Nuestras viviendas</Link>
        </nav>

        <PropertyGallery images={photos} title={property.title} />

        {(property.price !== null || property.price_period) && (
          <div className="sticky top-[4.5rem] z-30 mt-3 flex flex-wrap items-baseline gap-x-2 border-b border-ink-100 bg-white py-3 sm:top-[5.5rem]">
            {property.price !== null && <strong className="text-2xl sm:text-3xl">{formatPrice(property.price)}</strong>}
            {property.price_period && (
              <span className="text-sm text-ink-600">{property.price !== null && property.price_period !== 'total' ? '/ ' : ''}{propertyOptionLabel('price_period', property.price_period)}</span>
            )}
          </div>
        )}

        <div className="mt-5 space-y-6 sm:space-y-8">
          <PropertyHighlights property={property} />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {property.title && <h1 className="break-words text-2xl font-extrabold sm:text-display-sm">{property.title}</h1>}
              {property.city && <p className="mt-1 flex items-center gap-1.5 text-ink-600"><MapPin size={16} aria-hidden />{property.city}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ShareButton title={property.title ?? ''} />
              <FavoriteButton propertyId={property.id} className="static flex h-10 w-10 shadow-none ring-1 ring-inset ring-ink-200" />
            </div>
          </div>

          {property.description && <PropertyDescription description={property.description} />}
          <PropertyCharacteristics property={property} />

          {location.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><MapPin size={20} aria-hidden />Ubicación</h2>
              <dl className="grid gap-3 rounded-xl border border-ink-100 p-4 sm:grid-cols-2">
                {location.map(([label, value]) => (
                  <div key={label} className="min-w-0 break-words text-sm"><dt className="text-ink-600">{label}</dt><dd className="font-semibold">{value}</dd></div>
                ))}
              </dl>
            </section>
          )}

          {bookable && (
            <Link href={`/appartements/${property.slug}/reserva`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-canal-600 px-4 py-2 font-semibold text-white hover:bg-canal-700">
              <MessageCircle size={18} aria-hidden /> Solicitar una reserva
            </Link>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-bold">Viviendas similares</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => <PropertyCard key={item.id} property={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
