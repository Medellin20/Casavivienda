import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/utils/site-url';
import { Settings, ShieldCheck, ClipboardCheck, Globe } from 'lucide-react';
import { getSiteSettings } from '@/lib/data/site-settings';
import { getBankSettings } from '@/lib/data/bank';
import { SiteSettingsForm } from '@/components/admin/site-settings-form';

export const metadata: Metadata = { title: 'Parámetros' };

export default function AdminParametresPage() {
  const siteUrl = getSiteUrl();

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-extrabold text-ink-900">
        <Settings className="h-6 w-6 text-canal-600" />
        Parámetros
      </h1>

      <div className="max-w-2xl space-y-5">
        <SiteSettingsSection />
        <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-canal-600" />
            <h2 className="font-bold text-ink-900">Autenticación administrador</h2>
          </div>
          <p className="mt-2 text-sm text-ink-500">
            El acceso del administrador está protegido por una contraseña definida en la variable de entorno <code className="rounded bg-sand-200 px-1 py-0.5 text-xs">ADMIN_PASSWORD</code>.
            Le cookie de session est signé avec{' '}
            <code className="rounded bg-sand-200 px-1 py-0.5 text-xs">ADMIN_SESSION_SECRET</code>{' '}
            y expira después de 8 horas. Los intentos de conexión se limitan a 5 por ventana de 15 minutos por dirección IP.
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="h-5 w-5 text-canal-600" />
            <h2 className="font-bold text-ink-900">Tramitación de solicitudes</h2>
          </div>
          <p className="mt-2 text-sm text-ink-500">
            Después del registro de su solicitud, los clientes acceden a la última etapa de pago y envían su captura por correo electrónico. El equipo comprueba la documentación y confirma la continuación.
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <Globe className="h-5 w-5 text-canal-600" />
            <h2 className="font-bold text-ink-900">URL del sitio</h2>
          </div>
          <p className="mt-2 text-sm text-ink-500">
            URL pública configurada{' '}
            <code className="rounded bg-sand-200 px-1 py-0.5 text-xs">{siteUrl}</code>
          </p>
          <p className="mt-1 text-xs text-ink-400">
            Este valor se utiliza para SEO y enlaces de confirmación. Modificar{' '}
            <code className="rounded bg-sand-200 px-1 py-0.5 text-xs">NEXT_PUBLIC_site_URL</code>{' '}
            en <code>.env.local</code>.
          </p>
        </div>
      </div>
    </div>
  );
}

async function SiteSettingsSection() {
  const settings = await getSiteSettings();
  const bankSettings = await getBankSettings();
  if (!bankSettings) return null;

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5 sm:p-6">
      <h2 className="font-bold text-ink-900">Datos de contacto públicos</h2>
      <p className="mt-2 mb-4 text-sm text-ink-500">
        Modificar los gastos de visita y las opciones de pago para visitas y reservas.
      </p>
      <SiteSettingsForm settings={settings} bankSettings={bankSettings} />
    </div>
  );
}
