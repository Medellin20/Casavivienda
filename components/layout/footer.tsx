import { CONTACT_EMAIL } from '@/lib/utils/constants';
import { BrandLogo } from '@/components/shared/brand-logo';
import Link from 'next/link';
import { Github, Linkedin, Mail } from 'lucide-react';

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

const PROFESSIONAL_EMAIL = 'wendeouz@gmail.com';
const PROFILE_LINKS = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/zola-z%C3%A9ric-wendeou-79bb55253/', icon: Linkedin },
  { name: 'GitHub', href: 'https://github.com/Medellin20', icon: Github },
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
        <div className="container-app flex flex-wrap items-center justify-center gap-x-5 gap-y-2 py-4">
          <a
            href={`mailto:${PROFESSIONAL_EMAIL}`}
            className="inline-flex min-h-11 items-center gap-2 break-all text-sm text-ink-100 hover:text-canal-200 hover:underline"
          >
            <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
            {PROFESSIONAL_EMAIL}
          </a>
          <ul aria-label="Perfiles profesionales" className="flex flex-wrap justify-center gap-2">
            {PROFILE_LINKS.map(({ name, href, icon: Icon }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 px-3 text-sm font-semibold text-white transition-colors hover:border-canal-200 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canal-200"
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="container-app flex flex-col items-center justify-between gap-3 py-5 text-xs text-canal-200 sm:flex-row">
          <p>© {year} Casavivienda. Todos los derechos reservados.</p>
          <p>Alquiler de apartamentos en España</p>
        </div>
      </div>
    </footer>
  );
}
