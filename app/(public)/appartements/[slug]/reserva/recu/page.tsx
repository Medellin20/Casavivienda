import { PropertyTitle } from '@/components/properties/property-title';
import { CONTACT_EMAIL } from '@/lib/utils/constants';
import { BrandLogo } from '@/components/shared/brand-logo';
import { spanishLabel } from '@/lib/utils/spanish-display';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getViewingByReference } from '@/lib/data/dossier';
import { getBankSettings, isDemoBankSettings } from '@/lib/data/bank';
import { PrintPdfButton } from '@/components/shared/print-pdf-button';
import { formatDate, formatPrice } from '@/lib/utils/format';

export const metadata: Metadata = { robots: { index: false, follow: false }, title: 'Justificante de pago de la reserva' };

export default async function ViewingReceiptPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { ref?: string };
}) {
  if (!searchParams.ref || !/^[A-Z0-9-]{4,40}$/i.test(searchParams.ref)) notFound();

  const viewing = await getViewingByReference(searchParams.ref);
  if (!viewing || (viewing as any).properties?.slug !== params.slug) notFound();

  const bank = await getBankSettings();
  const property = (viewing as any).properties;
  const client = (viewing as any).clients;
  const bankIsDemo = bank ? isDemoBankSettings(bank) : true;
  const receiptDate = viewing.created_at;
  const paymentConfirmed = Boolean(viewing.paid_at) || viewing.status === 'paid';
  const propertyAddress = [property?.address, property?.postal_code, property?.city]
    .filter(Boolean)
    .join(', ');

  return (
    <main className="receipt-page container-app py-8 sm:py-12">
      <div className="receipt-actions no-print mx-auto mb-5 flex max-w-4xl flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Link href={`/appartements/${params.slug}/reserva/confirmation?ref=${encodeURIComponent(viewing.reference)}`} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900">
          <ArrowLeft className="h-4 w-4" /> Volver a la confirmación
        </Link>
        <PrintPdfButton />
      </div>

      <article className="receipt-sheet mx-auto max-w-4xl border border-ink-100 bg-white p-5 shadow-card sm:p-10">
        <header className="flex flex-col justify-between gap-5 border-b-2 border-canal-800 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div>
              <BrandLogo className="w-48" />
              <p className="mt-2 text-xs font-semibold text-ink-500">Alquiler inmobiliario en España</p>
            </div>
          </div>
          <div className="border-l-2 border-canal-800 pl-4 text-sm leading-6 text-ink-600 sm:text-right">
            <a href={`mailto:${CONTACT_EMAIL}`} className="break-all underline">{CONTACT_EMAIL}</a>
          </div>
        </header>

        <div className="border-b border-canal-800 py-6 text-center sm:py-7">
          <h1 className="text-3xl font-black tracking-wide text-canal-900 sm:text-4xl">JUSTIFICANTE DE PAGO</h1>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.22em] text-canal-800">Detalles de la solicitud y del pago</p>
          <p className="mx-auto mt-3 max-w-xl rounded-md bg-sky-100 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-canal-900 sm:text-sm">Gastos de reserva · Pago {paymentConfirmed ? 'confirmado' : 'pendiente'}</p>
        </div>

        <section className="receipt-grid mt-5 grid max-w-xl grid-cols-1 gap-0 overflow-hidden border border-canal-100">
          <ReceiptRow label="Referencia" value={viewing.reference} />
          <ReceiptRow label="Fecha de solicitud" value={formatDate(receiptDate)} />
          <ReceiptRow label="Estado del pago" value={paymentConfirmed ? 'Pago confirmado' : 'A la espera de pago'} />
          <ReceiptRow label="Fecha de pago" value={viewing.paid_at ? formatDate(viewing.paid_at) : 'Pendiente de confirmación'} />
        </section>

        <ReceiptSection title="DATOS DEL CLIENTE">
          <ReceiptRow label="Nombre" value={`${client?.first_name ?? ''} ${client?.last_name ?? ''}`.trim() || '—'} />
          <ReceiptRow label="Correo electrónico" value={client?.email ?? '—'} />
          <ReceiptRow label="Teléfono" value={(viewing as any).clients?.phone ?? '—'} />
        </ReceiptSection>

        <ReceiptSection title="DATOS DE LA VIVIENDA">
          <ReceiptRow label="Vivienda" value={<PropertyTitle title={property?.title ?? '—'} />} />
          <ReceiptRow label="Dirección" value={propertyAddress || property?.city || '—'} />
          <ReceiptRow label="Visita prevista" value={`${formatDate(viewing.requested_date)} · ${viewing.requested_time_slot}`} />
        </ReceiptSection>

        <ReceiptSection title="DATOS DEL PAGO">
          <ReceiptRow label="Descripción" value={`Gastos de reserva · ${viewing.reference}`} />
          <ReceiptRow label="Importe" value={formatPrice(viewing.fee_amount)} strong />
          <ReceiptRow label="Forma de pago" value="Transferencia bancaria o pago en línea" />
          <ReceiptRow label="Beneficiario" value={bank?.beneficiary_name || 'Pendiente de configurar'} />
          <ReceiptRow label="IBAN" value={bank?.iban || 'Pendiente de configurar'} mono />
          {bank?.bic && <ReceiptRow label="BIC / SWIFT" value={bank.bic} mono />}
          {bank?.bank_name && <ReceiptRow label="Banco" value={bank.bank_name} />}
        </ReceiptSection>

        <p className="mt-5 border-l-4 border-canal-700 bg-canal-50 p-4 text-sm leading-6 text-ink-700">
          {paymentConfirmed
            ? 'Este documento confirma el registro de su solicitud de reserva y el pago asociado a su expediente.'
            : 'Este documento confirma el registro de su solicitud de reserva. El pago está pendiente de validación. Conserve este documento e indique su referencia si realiza una transferencia.'}
          {' '}Los gastos de reserva son reembolsables.
          {bankIsDemo && <span className="mt-2 block font-semibold text-red-700">Los datos bancarios están a la espera de la configuración. Compruebe la información de pago del equipo antes de cualquier transferencia.</span>}
          {bank?.payment_instructions && <span className="mt-2 block">{spanishLabel(bank.payment_instructions)}</span>}
        </p>

        <footer className="mt-8 flex flex-col justify-between gap-5 border-t border-ink-200 pt-5 text-sm text-ink-600 sm:flex-row sm:items-end">
          <div>
            <p>Gracias por su confianza.</p>
            <p className="mt-3 font-bold text-canal-900">Casavivienda</p>
            <p className="text-xs">Alquiler y venta de inmuebles en España</p>
          </div>
          <p className="text-xs text-ink-400">Documento creado el {formatDate(new Date())}</p>
        </footer>
      </article>

      <p className="no-print mx-auto mt-4 max-w-4xl text-center text-xs text-ink-400">En la ventana de impresión, seleccione "Seleccione Guardar en formato PDF " para descargar la prueba.</p>
    </main>
  );
}

function ReceiptSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 overflow-hidden rounded-lg border border-canal-100">
      <h2 className="bg-canal-800 px-4 py-2 text-sm font-bold tracking-wide text-white">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function ReceiptRow({ label, value, strong = false, mono = false }: { label: string; value: React.ReactNode; strong?: boolean; mono?: boolean }) {
  return (
    <div className="receipt-row grid grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.5fr)] border-b border-white bg-canal-50/80 last:border-b-0">
      <span className="px-3 py-2 text-sm text-ink-600 sm:px-4">{label}</span>
      <span className={`break-words px-3 py-2 text-sm text-canal-900 sm:px-4 ${strong ? 'text-lg font-extrabold' : 'font-medium'} ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
