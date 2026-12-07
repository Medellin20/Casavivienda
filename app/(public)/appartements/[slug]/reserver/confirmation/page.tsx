import { CONTACT_EMAIL } from '@/lib/utils/constants';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getReservationByReference } from '@/lib/data/dossier';
import { getPropertyBySlug } from '@/lib/data/properties';
import { getMonthlyReservationFee } from '@/lib/utils/property-booking';
import { CheckCircle2, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSiteSettings } from '@/lib/data/site-settings';
import { getBankSettings } from '@/lib/data/bank';
import { BankTransferInstructions } from '@/components/shared/bank-transfer-instructions';

export const metadata = { title: 'Solicitud de reserva enviada' };

export default async function ReservationConfirmationPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { ref?: string };
}) {
  const reference = searchParams.ref;
  const reservation = reference ? await getReservationByReference(reference) : null;
  if (reference && reservation?.properties?.slug !== params.slug) notFound();
  const property = reservation?.fee_amount == null ? await getPropertyBySlug(params.slug) : null;
  const reservationFee = reservation?.fee_amount ?? (property ? getMonthlyReservationFee(property) : null);
  if (reservationFee === null) notFound();

  const [siteSettings, bankSettings] = await Promise.all([
    getSiteSettings().catch(() => null),
    getBankSettings(),
  ]);
  const paymentLink = siteSettings?.payment_link;
  const showPaymentLink = siteSettings?.show_payment_link && paymentLink;
  const showBankDetails = Boolean(bankSettings?.show_on_confirmations && bankSettings);

  return (
    <div className="container-app flex min-h-[70vh] items-center justify-center py-6 sm:py-14">
      <div className="w-full max-w-3xl rounded-3xl border border-ink-100 bg-white p-5 text-center shadow-card sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-canal-50 text-canal-600">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-xl font-extrabold text-ink-900 sm:text-2xl">
          Tu expediente ha sido enviado.
        </h1>

        <div className="mt-6 grid items-start gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          {showPaymentLink && (
            <a
              href={paymentLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-fit min-h-12 w-full items-center justify-center rounded-xl bg-canal-700 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-canal-800"
            >
              Pagar los gastos de reserva en línea
            </a>
          )}
          {showBankDetails && bankSettings && (
            <div className="h-fit">
              <BankTransferInstructions bankSettings={bankSettings} amount={reservationFee} reference={reservation?.reference} />
            </div>
          )}
        </div>

        {(showPaymentLink || showBankDetails) && (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold leading-relaxed text-red-700">
            Después del pago, envíe una captura de pantalla del justificante de pago por correo electrónico a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        )}

        <Link href="/appartements" className="mt-8 inline-block w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <Home className="h-4 w-4" />
            Ver otras viviendas
          </Button>
        </Link>
      </div>
    </div>
  );
}
