import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  Home,
  FileText,
  PlusCircle,
} from 'lucide-react';
import { getDashboardStats, getRecentAdminLogs } from '@/lib/data/admin-stats';
import { StatCard } from '@/components/admin/stat-card';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils/format';
import type { DashboardStats } from '@/types';

const ADMIN_ACTION_LABELS: Record<string, string> = {
  'admin.login': 'Conexión a la administración',
  'admin.logout': 'Cerrar la conexión de la administración',
  'bank_settings.update': 'Datos bancarios actualizados',
  'site_settings.update': 'Configuración del sitio actualizado',
  'property.create': 'Apartamento añadido',
  'property.update': 'Apartamento modificado',
  'property.delete': 'Apartamento borrado',
  'property.status_change': 'Situación de un apartamento modificado',
  'property.images_upload': 'Fotos añadidas a un apartamento',
  'property.publish': 'Apartamento publicado',
  'property.unpublish': 'Apartamento publicado',
  'viewing.status_change': 'Situación de una visita modificada',
  'viewing.payment_received': 'Pago de visita recibido',
  'reservation.status_change': 'Estado de una reserva modificada',
  'guarantee.status_change': 'Estado de una garantía modificada',
  'refund.status_change': 'Situación de un reembolso modificado',
};

export const metadata: Metadata = { title: 'Panel de control' };
export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const [statsResult, logsResult] = await Promise.allSettled([
    getDashboardStats(),
    getRecentAdminLogs(),
  ]);

  const stats: DashboardStats = statsResult.status === 'fulfilled'
    ? statsResult.value
    : {
        totalProperties: 0,
        availableProperties: 0,
        reservedProperties: 0,
        rentedProperties: 0,
        draftProperties: 0,
        viewingRequestsTotal: 0,
        viewingsToday: 0,
        reservationsPending: 0,
  };
  const logs = logsResult.status === 'fulfilled' ? logsResult.value : [];
  const dataLoadFailed = [statsResult, logsResult].some((result) => result.status === 'rejected');

  return (
    <div>
      {dataLoadFailed && (
        <div role="alert" className="mb-6 rounded-2xl border border-brick-200 bg-brick-50 p-4 text-sm text-brick-700">
          No se han podido cargar algunos datos. Compruebe las variables Supabase del despliegue.
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900">Panel de control</h1>
          <p className="mt-1 text-sm text-ink-500">Vista de conjunto de la actividad de la agencia.</p>
        </div>
        <Link href="/admin/appartements/nouveau" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <PlusCircle className="h-4 w-4" />
            Añadir una vivienda
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard href="/admin/appartements" icon={Building2} label="Total de viviendas" value={stats.totalProperties} />
        <StatCard href="/admin/appartements?status=available" icon={Home} label="Disponibles" value={stats.availableProperties} tone="positive" />
        <StatCard href="/admin/appartements?status=reserved" icon={Clock} label="Reservados" value={stats.reservedProperties} tone="warning" />
        <StatCard href="/admin/appartements?status=rented" icon={CheckCircle2} label="Alquilados" value={stats.rentedProperties} />
        <StatCard href="/admin/appartements?status=draft" icon={FileText} label="Borradores" value={stats.draftProperties} />
      </div>

      <div className="mt-8 rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
        <h2 className="font-bold text-ink-900">Actividad reciente</h2>
        {logs.length === 0 ? (
          <p className="mt-3 text-sm text-ink-400">No hay acciones registradas en este momento.</p>
        ) : (
          <ul className="mt-4 divide-y divide-ink-100">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="min-w-0 text-ink-700">{ADMIN_ACTION_LABELS[log.action] ?? 'Acción administrativa'}</span>
                <span className="shrink-0 text-xs text-ink-400">{formatDateTime(log.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
