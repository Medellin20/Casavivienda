import { CONTACT_EMAIL } from '@/lib/utils/constants';
import { BrandLogo } from '@/components/shared/brand-logo';
import Link from 'next/link';
import { Facebook, Instagram, Linkedin, Mail } from 'lucide-react';

const COLUMN_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/appartements', label: 'Nuestras viviendas' },
  { href: '/comment-ca-marche', label: 'Cómo funciona' },
  { href: '/a-propos', label: 'Quiénes somos' },
  { href: '/contact', label: 'Contacto' },
  { href: '/faq', label: 'FAQ' },
];

const LEGAL_LINKS = [
  { href: '/mentions-legales', label: 'Aviso legal' },
  { href: '/confidentialite', label: 'Confidencialidad' },
  { href: '/conditions-generales', label: 'Condiciones generales' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-canal-400/40 bg-ink-950 text-white">
      <div className="container-app grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo className="w-44" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-100">
            Tu agencia de alquiler de apartamentos en España. Te acompañamos desde la búsqueda hasta la mudanza.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href="#"
              aria-label="Facebook"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-canal-200 transition-colors hover:bg-white/20"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href="#"
              aria-label="Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-canal-200 transition-colors hover:bg-white/20"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="#"
              aria-label="LinkedIn"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-canal-200 transition-colors hover:bg-white/20"
            >
              <Linkedin className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-eyebrow uppercase text-canal-200">Navegación</h3>
          <ul className="mt-4 space-y-2.5">
            {COLUMN_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-ink-100 transition-colors hover:text-canal-200 hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-eyebrow uppercase text-canal-200">Información legal</h3>
          <ul className="mt-4 space-y-2.5">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-ink-100 transition-colors hover:text-canal-200 hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-eyebrow uppercase text-canal-200">Contacto</h3>
          <ul className="mt-4 space-y-3">
            <li>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex min-w-0 items-center gap-2.5 break-all text-sm text-ink-100 transition-colors hover:text-canal-200 hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" />
                {CONTACT_EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="container-app flex flex-col items-center justify-between gap-3 py-5 text-xs text-canal-200 sm:flex-row">
          <p>© {year} Casavivienda. Todos los derechos reservados.</p>
          <p>Alquiler de apartamentos en España</p>
        </div>
      </div>
    </footer>
  );
}
