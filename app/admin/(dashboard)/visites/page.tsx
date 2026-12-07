import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllViewingsAdmin } from '@/lib/data/admin-lists';
import { updateViewingStatus } from '@/actions/admin-viewings';
import { StatusSelect } from '@/components/admin/status-select';
import { ApproveViewingButton } from '@/components/admin/approve-viewing-button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { AutoSubmitSelect } from '@/components/admin/auto-submit-select';
import { formatDate, formatDateTime } from '@/lib/utils/format';
import { VIEWING_STATUS_LABELS } from '@/lib/utils/constants';
import type { ViewingStatus } from '@/types/database';

export const metadata: Metadata = { title: 'Reservas' };
export const dynamic = 'force-dynamic';

const STATUS_OPTIONS = Object.entries(VIEWING_STATUS_LABELS).map(([value, label]) => ({
  value: value as ViewingStatus,
  label,
}));

export default async function AdminViewingsPage({ searchParams }: { searchParams: { status?: string; date?: string; request?: string } }) {
  const today = new Date().toISOString().slice(0, 10);
  const { viewings, error } = await getAllViewingsAdmin({
    status: searchParams.status,
    request: searchParams.request,
    date: searchParams.date === 'today' ? today : undefined,
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">Reservas</h1>
          <p className="mt-1 text-sm text-ink-500">
            {viewings.length} solicitudes{searchParams.date === 'today' ? ' previstas para hoy' : ''}.
          </p>
        </div>
        <form action="/admin/visites" method="get" className="w-full sm:w-auto">
          <AutoSubmitSelect name="status" defaultValue={searchParams.status} className="sm:w-56">
            {searchParams.date === 'today' && <option value="">Todas las reservas con visita prevista para hoy</option>}
            {searchParams.date !== 'today' && <option value="">Todos los estados</option>}
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </AutoSubmitSelect>
          {searchParams.date === 'today' && <input type="hidden" name="date" value="today" />}
        </form>
        {(searchParams.request || searchParams.status || searchParams.date === 'today') && (
          <Link href="/admin/visites" className="text-sm font-medium text-canal-700 hover:text-canal-900">
            Reiniciar filtros
          </Link>
        )}
      </div>

      {error ? (
        <div role="alert" className="rounded-2xl border border-brick-200 bg-brick-50 p-5 text-sm text-brick-700">
          No se pueden cargar las reservas: {error}
        </div>
      ) : viewings.length === 0 ? (
        <EmptyState title="Ninguna solicitud de reserva" />
      ) : (
        <div className="space-y-3">
          {viewings.map((viewing) => (
            <div key={viewing.id} className="rounded-2xl border border-ink-100 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{viewing.reference}</p>
                  <Link href={`/admin/appartements/${viewing.property_id}`} className="font-bold text-ink-900 hover:text-canal-600">
                    {viewing.properties?.title}
                  </Link>
                  <p className="mt-0.5 text-sm text-ink-500">{viewing.properties?.city}</p>
                </div>
                <Badge variant="outline">{VIEWING_STATUS_LABELS[viewing.status as ViewingStatus]}</Badge>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-ink-600 sm:grid-cols-2 lg:grid-cols-4">
                <p className="break-words">
                  <span className="text-ink-400">Cliente: </span>
                  {viewing.clients?.first_name} {viewing.clients?.last_name}
                </p>
                <p>
                  <span className="text-ink-400">Contacto: </span>
                  {viewing.clients?.email} · {viewing.clients?.phone}
                </p>
                <p>
                  <span className="text-ink-400">Horario de visita: </span>
                  {formatDate(viewing.requested_date)} · {viewing.requested_time_slot}
                </p>
              </div>

              {viewing.contract_data && (
                <details className="mt-4 rounded-xl bg-sand-100/60 p-3 text-sm text-ink-700">
                  <summary className="cursor-pointer font-semibold">Datos para el contrato</summary>
                  <dl className="mt-3 grid gap-3 break-words sm:grid-cols-2">
                    {[
                      ['Nombre y apellidos', `${viewing.contract_data.firstName} ${viewing.contract_data.lastName}`],
                      ['Correo electrónico', viewing.contract_data.email],
                      ['Teléfono', viewing.contract_data.phone],
                      ['Domicilio actual', viewing.contract_data.currentAddress],
                      ['Fecha de entrada deseada', formatDate(viewing.contract_data.desiredMoveInDate)],
                      ['Duración del alquiler', `${viewing.contract_data.durationMonths} meses`],
                      ['Ocupantes', viewing.contract_data.occupantsCount],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-ink-500">{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}

              <div className="mt-3 flex flex-col gap-3 border-t border-ink-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-ink-400">Recibido el {formatDateTime(viewing.created_at)}</span>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  {viewing.status !== 'confirmed' && viewing.status !== 'completed' && viewing.status !== 'cancelled' && (
                    <ApproveViewingButton viewingId={viewing.id} />
                  )}
                  <StatusSelect
                    value={viewing.status as ViewingStatus}
                    options={STATUS_OPTIONS}
                    onUpdate={updateViewingStatus.bind(null, viewing.id)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
