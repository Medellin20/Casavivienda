import { PropertyTitle } from '@/components/properties/property-title';
import { CONTACT_EMAIL } from '@/lib/utils/constants';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Download, Home } from 'lucide-react';
import { getViewingByReference } from '@/lib/data/dossier';
import { buttonClasses } from '@/components/ui/button';
import { VIEWING_STATUS_LABELS } from '@/lib/utils/constants';
import { formatDate } from '@/lib/utils/format';
import { getSiteSettings } from '@/lib/data/site-settings';
import { getBankSettings } from '@/lib/data/bank';
import { BankTransferInstructions } from '@/components/shared/bank-transfer-instructions';
import { formatPrice } from '@/lib/utils/format';

export const metadata = { robots: { index: false, follow: false }, title: 'Solicitud de reserva enviada' };

export default async function ViewingConfirmationPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { ref?: string };
}) {
  if (!searchParams.ref) notFound();
  const viewing = await getViewingByReference(searchParams.ref);
  if (!viewing || viewing.properties?.slug !== params.slug) notFound();

  const property = viewing.properties;
  const [siteSettings, bankSettings] = await Promise.all([
    getSiteSettings().catch(() => {
      console.error('RESERVATION PAYMENT LINK SETTINGS UNAVAILABLE');
      return null;
    }),
    getBankSettings(),
  ]);
  const paymentLink = siteSettings?.payment_link;
  const showPaymentLink = Boolean(siteSettings?.show_payment_link && paymentLink);
  const showBankDetails = Boolean(bankSettings?.show_on_confirmations && bankSettings);

  return (
    <div className="container-app flex min-h-[70vh] items-start justify-center py-6 sm:py-10">
      <div className="w-full max-w-5xl rounded-2xl border border-ink-100 bg-white p-4 shadow-card sm:p-7 lg:p-9">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-8 ring-emerald-50/60">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">Su solicitud de reserva ha sido recibida</h1>
          <p className="mt-2 text-sm text-ink-500">Referencia: <span className="font-bold text-canal-800">{viewing.reference}</span></p>
        </div>

        <div className="mt-6 grid gap-2 rounded-2xl border border-ink-100 bg-sand-100/50 p-4 text-left text-sm sm:grid-cols-2 sm:gap-x-8 sm:gap-y-3 sm:p-5">
          <Row label="Vivienda" value={<PropertyTitle title={property?.title ?? '—'} />} />
          <Row label="Fecha propuesta para la visita" value={formatDate(viewing.requested_date)} />
          <Row label="Horario" value={viewing.requested_time_slot} />
          <div className="flex items-center justify-between gap-3 border-t border-ink-100 pt-2 sm:border-0 sm:pt-0">
            <span className="text-ink-500">Situación</span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{VIEWING_STATUS_LABELS[viewing.status] ?? viewing.status}</span>
          </div>
        </div>

        <div className={`mt-5 grid items-start gap-4 lg:gap-5 ${showPaymentLink && showBankDetails ? 'lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.2fr)]' : ''}`}>
          {showPaymentLink && (
            <section className="rounded-2xl border border-canal-100 bg-canal-50/60 p-4 text-left sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-canal-700">Gastos de reserva pendientes de pago</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink-900">{formatPrice(viewing.fee_amount)}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">Abone los gastos mediante el enlace de pago. Puede consultar el estado de su solicitud en su expediente.</p>
              <a href={paymentLink} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-canal-800 px-4 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-canal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canal-700 focus-visible:ring-offset-2">
                Pagar gastos de reserva
              </a>
            </section>
          )}
          {showBankDetails && bankSettings && (
            <div className="min-w-0">
              <BankTransferInstructions bankSettings={bankSettings} reference={viewing.reference} amount={viewing.fee_amount} />
            </div>
          )}
        </div>

        {(showPaymentLink || showBankDetails) && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-center text-sm leading-relaxed text-amber-950 sm:p-4">
            Después del pago, envíe una captura de pantalla del justificante de pago por correo electrónico a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a> e indique la referencia de su solicitud.
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <Link href={`/appartements/${property.slug}/reserva/recu?ref=${encodeURIComponent(viewing.reference)}`}
            className={buttonClasses('outline', 'md', 'min-h-11 h-auto min-w-0 py-2 text-center leading-tight')}>
            <Download className="h-4 w-4 shrink-0" aria-hidden /> Descargar justificante en PDF
          </Link>
          <Link href="/mon-compte" className={buttonClasses('outline', 'md', 'min-h-11 h-auto min-w-0 py-2 text-center leading-tight')}>
            Consultar mi expediente
          </Link>
          <Link href="/appartements" className={buttonClasses('primary', 'md', 'min-h-11 h-auto min-w-0 py-2 text-center leading-tight sm:col-span-2 lg:col-span-1')}>
            <Home className="h-4 w-4 shrink-0" aria-hidden /> Ver otras viviendas
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-ink-100 py-2 last:border-0 sm:py-0">
      <span className="shrink-0 text-ink-500">{label}</span>
      <span className="min-w-0 break-words text-right font-semibold text-ink-800">{value}</span>
    </div>
  );
}
