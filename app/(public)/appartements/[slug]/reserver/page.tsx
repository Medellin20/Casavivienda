import { PropertyTitle } from '@/components/properties/property-title';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { PropertyWatermark } from '@/components/properties/property-watermark';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getPropertyBySlug } from '@/lib/data/properties';
import { ReservationForm } from '@/components/forms/reservation-form';
import { formatPrice } from '@/lib/utils/format';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';

export const metadata: Metadata = { title: 'Reservar esta vivienda' };

export default async function ReservationPage({ params }: { params: { slug: string } }) {
  const property = await getPropertyBySlug(params.slug);
  if (!property) notFound();

  const fee = getMonthlyReservationFee(property);
  if (fee === null) notFound();

  const primaryImage = property.property_photos.find((i) => i.is_main) ?? property.property_photos[0];

  return (
    <div className="container-app py-6 sm:py-14">
      <Link
        href={`/appartements/${property.slug}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a la vivienda
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-ink-100 bg-white p-4 shadow-soft sm:p-8">
            <h1 className="text-display-sm font-extrabold text-ink-900">Reservar esta vivienda</h1>
            <p className="mt-1.5 text-ink-500"><PropertyTitle title={property.title} /></p>
            <div className="mt-5 rounded-xl border border-canal-200 bg-canal-50 p-4 text-sm leading-relaxed text-canal-800">
              <strong>Gastos de reserva: {formatPrice(fee)}.</strong>{' '}
              Este importe equivale a dos tercios del alquiler mensual. Completa tu expediente para acceder a las instrucciones de pago.
            </div>
            <div className="mt-8">
              <ReservationForm
                propertyId={property.id}
                propertyTitle={property.title ?? ''}
                reservationFee={formatPrice(fee)}
                confirmationUrl={`/appartements/${property.slug}/reserver/confirmation`}
              />
            </div>
          </div>
        </div>

        <aside className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft">
            {primaryImage && (
              <div className="relative aspect-[4/3] w-full">
                <Image src={primaryImage.url} alt={property.title ?? ''} fill sizes="(max-width: 1023px) 100vw, 40vw" className="object-cover" />
                <PropertyWatermark />
              </div>
            )}
            <div className="p-5">
              <h2 className="text-ink-900"><PropertyTitle title={property.title} /></h2>
              <p className="mt-1 text-sm text-ink-500">
                {property.district ? `${property.district}, ` : ''}
                {property.city}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
