import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sendAdminMailTest, retryReservationNotification, processPendingReservationNotifications } from '@/actions/admin-notifications';
import { NotificationAction } from '@/components/admin/notification-action';
import { isValidAdminSessionToken } from '@/lib/auth/admin-session';
import { getResendDiagnostics } from '@/lib/notifications/email';
import { createAdminClient } from '@/lib/supabase/admin';
import { ADMIN_SESSION_COOKIE } from '@/lib/utils/constants';
import { formatDateTime } from '@/lib/utils/format';
import type { ReservationNotification } from '@/types/database';

export const metadata = { title: 'Notificaciones por correo' };
export const dynamic = 'force-dynamic';

const LABELS = {
  pending: 'En cola',
  sending: 'Enviando',
  sent: 'Aceptada por el proveedor',
  failed: 'Envío fallido',
};
const PAGE_SIZE = 25;

export default async function NotificationsPage({ searchParams }: { searchParams: { status?: string; page?: string } }) {
  if (!(await isValidAdminSessionToken(cookies().get(ADMIN_SESSION_COOKIE)?.value).catch(() => false))) {
    redirect('/admin/login');
  }

  const diagnostics = getResendDiagnostics();
  const db = createAdminClient();
  const status = Object.hasOwn(LABELS, searchParams.status ?? '') ? searchParams.status as ReservationNotification['status'] : undefined;
  const rawPage = Number(searchParams.page ?? 1);
  const page = Number.isSafeInteger(rawPage) ? Math.min(10000, Math.max(1, rawPage)) : 1;
  const offset = (page - 1) * PAGE_SIZE;
  let query = db.from('reservation_notifications').select('*')
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + PAGE_SIZE);
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  const jobs = (data ?? []).slice(0, PAGE_SIZE);
  const attempts = jobs.length > 0
    ? await db.from('reservation_notification_attempts').select('*')
      .in('notification_id', jobs.map((job) => job.id)).order('started_at', { ascending: false })
    : null;

  const pageLink = (number: number) => `/admin/notificaciones?page=${number}${status ? `&status=${status}` : ''}`;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-ink-900">Notificaciones por correo</h1>
      <section className="space-y-3 rounded-2xl border border-ink-100 bg-white p-5">
        <h2 className="font-bold">Configuración de Resend en el servidor</h2>
        <dl className="space-y-1 text-sm text-ink-700">
          <div><dt className="inline font-semibold">Clave de API </dt><dd className="inline">{diagnostics.apiKeyConfigured ? 'Configurada' : 'Pendiente de configurar'}</dd></div>
          <div><dt className="inline font-semibold">Remitente </dt><dd className="inline">{diagnostics.senderValid ? 'Formato válido' : diagnostics.senderConfigured ? 'Formato no válido' : 'Pendiente de configurar'}</dd></div>
          <div><dt className="inline font-semibold">Destinatarios </dt><dd className="inline">{diagnostics.recipientsValid ? 'Formato válido' : diagnostics.recipientsConfigured ? 'Formato no válido' : 'Pendientes de configurar'}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <NotificationAction action={sendAdminMailTest} label="Enviar correo de prueba" />
          <NotificationAction action={processPendingReservationNotifications} label="Procesar avisos pendientes" />
        </div>
        <p className="text-xs text-ink-500">Un envío de prueba cada cinco minutos. Revise la bandeja de entrada tras la aceptación de Resend.</p>
      </section>

      <nav aria-label="Filtrar notificaciones por estado" className="flex flex-wrap gap-4 text-sm text-canal-800">
        <Link href="/admin/notificaciones" aria-current={!status ? 'page' : undefined}>Todas</Link>
        {Object.entries(LABELS).map(([value, label]) => (
          <Link key={value} href={`/admin/notificaciones?status=${value}`} aria-current={status === value ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>

      {(error || attempts?.error) && <p role="alert" className="text-sm text-red-700">No se pudo cargar todo el registro de notificaciones.</p>}
      {!error && jobs.length === 0 && <p className="text-sm text-ink-500">No hay notificaciones para este filtro.</p>}

      {jobs.map((job) => {
        const terminal = job.status === 'failed' && !job.next_attempt_at;
        const path = job.notification_type === 'viewing' ? '/admin/visites' : '/admin/reservations';
        const history = attempts?.data?.filter((attempt) => attempt.notification_id === job.id) ?? [];
        return (
          <section key={job.id} className="space-y-2 rounded-xl border border-ink-100 bg-white p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <Link href={`${path}?request=${job.request_id}`} className="font-bold text-canal-800 underline">{job.reference}</Link>
              <span className="font-semibold">{terminal ? 'Reintentos agotados' : LABELS[job.status]}</span>
            </div>
            <p>{job.audience === 'customer' ? 'Justificante para el cliente' : 'Aviso interno'} · {job.notification_type === 'viewing' ? 'Reserva' : 'Solicitud de alquiler'} · {formatDateTime(job.created_at)} · {job.attempts} intento(s)</p>
            {job.next_attempt_at && <p>Próximo intento desde {formatDateTime(job.next_attempt_at)}</p>}
            {job.sent_at && <p>El proveedor aceptó el envío el {formatDateTime(job.sent_at)}</p>}
            {job.last_error && <p>Código técnico <code>{job.last_error}</code></p>}
            {history.length > 0 && (
              <details>
                <summary className="cursor-pointer">Historial de intentos</summary>
                <ul className="mt-2 space-y-1">
                  {history.map((attempt) => (
                    <li key={attempt.attempt}>
                      #{attempt.attempt} · {formatDateTime(attempt.started_at)} ·{' '}
                      {attempt.finished_at ? formatDateTime(attempt.finished_at) : 'En curso'}
                      {' · '}{attempt.error_code ?? (attempt.finished_at ? 'Aceptado por el proveedor' : 'Sin respuesta')}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {terminal && <NotificationAction action={retryReservationNotification.bind(null, job.id)} label="Volver a poner en cola" />}
          </section>
        );
      })}
      <nav aria-label="Paginación" className="flex gap-4 text-sm text-canal-800">
        {page > 1 && <Link href={pageLink(page - 1)}>Anterior</Link>}
        {(data?.length ?? 0) > PAGE_SIZE && <Link href={pageLink(page + 1)}>Siguiente</Link>}
      </nav>
    </div>
  );
}
