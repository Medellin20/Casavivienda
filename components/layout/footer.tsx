import { CompanyDetails } from '@/components/shared/company-details';
import { CONTACT_EMAIL } from '@/lib/utils/constants';
import { BrandLogo } from '@/components/shared/brand-logo';
import Link from 'next/link';
import { Mail } from 'lucide-react';

const COLUMN_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/appartements', label: 'Nuestras viviendas' },
  { href: '/comment-ca-marche', label: 'Cómo funciona' },
  { href: '/a-propos', label: 'Quiénes somos' },
  { href: '/contact', label: 'Contacto' },
  { href: '/faq', label: 'Preguntas frecuentes' },
];

const LEGAL_LINKS = [
  { href: '/mentions-legales', label: 'Aviso legal' },
  { href: '/confidentialite', label: 'Política de privacidad' },
  { href: '/conditions-generales', label: 'Condiciones generales' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-canal-400/50 bg-ink-900 text-white">
      <div className="container-app grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo className="w-fit" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-100">
            Casavivienda · Servicios de alquiler de viviendas en España.
          </p>
        </div>

        <div>
          <h2 className="font-display text-lg font-semibold text-canal-200">Navegación</h2>
          <ul className="mt-2 sm:mt-4 sm:space-y-2.5">
            {COLUMN_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 items-center sm:inline text-sm text-ink-100 transition-colors hover:text-canal-200 hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-lg font-semibold text-canal-200">Información legal</h2>
          <ul className="mt-2 sm:mt-4 sm:space-y-2.5">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 items-center sm:inline text-sm text-ink-100 transition-colors hover:text-canal-200 hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-lg font-semibold text-canal-200">Contacto</h2>
          <ul className="mt-4 space-y-3">
            <li>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex min-h-11 sm:min-h-0 min-w-0 items-center gap-2.5 [overflow-wrap:anywhere] text-sm text-ink-100 transition-colors hover:text-canal-200 hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" />
                {CONTACT_EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <CompanyDetails className="container-app grid gap-5 py-6 text-sm leading-relaxed text-ink-100 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8 [&_dt]:mb-1 [&_dt]:text-canal-200" />
        <div className="container-app flex flex-col items-center justify-between gap-3 py-5 text-xs text-canal-200 sm:flex-row">
          <p>© {year} Casavivienda. Todos los derechos reservados.</p>
          <p>Alquiler de apartamentos en España</p>
        </div>
      </div>
    </footer>
  );
}
