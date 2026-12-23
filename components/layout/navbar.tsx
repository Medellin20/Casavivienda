'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, UserRound, X } from 'lucide-react';
import { BrandLogo } from '@/components/shared/brand-logo';
import { cn } from '@/lib/utils/cn';

const links = [
  { href: '/', label: 'Inicio' },
  { href: '/appartements', label: 'Viviendas' },
  { href: '/comment-ca-marche', label: 'Cómo funciona' },
  { href: '/a-propos', label: 'Quiénes somos' },
  { href: '/contact', label: 'Contacto' },
  { href: '/faq', label: 'Preguntas frecuentes' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const active = (href: string) => pathname === href || (href === '/appartements' && pathname.startsWith('/appartements/'));

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    }
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-ink-100 bg-white/95 backdrop-blur-md">
      <nav aria-label="Navegación principal" className="container-app flex min-h-16 sm:min-h-[4.5rem] items-center justify-between gap-2 py-2 sm:gap-4">
        <Link href="/" onClick={() => setOpen(false)}><BrandLogo priority /></Link>
        <div className="hidden items-center gap-5 lg:flex xl:gap-7">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}
              className={cn('py-3 text-sm font-bold hover:text-canal-700', active(href) ? 'text-canal-700 underline decoration-canal-400 decoration-2 underline-offset-8' : 'text-ink-700')}>
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/mon-compte" aria-label="Mi cuenta" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-ink-200 px-3 text-sm font-bold hover:bg-sand-100 sm:px-4">
            <UserRound size={17} aria-hidden /><span className="hidden sm:inline">Mi cuenta</span>
          </Link>
          <button ref={toggle} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="public-navigation-mobile"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'} className="grid h-11 w-11 place-items-center rounded-full bg-ink-900 text-white lg:hidden">
            {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </nav>
      <AnimatePresence initial={false}>
        {open && (
          <motion.nav id="public-navigation-mobile" aria-label="Menú móvil"
            initial={reducedMotion ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: reducedMotion ? 0 : 0.18 }}
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4.5rem)] overflow-auto border-y border-ink-100 bg-white shadow-card lg:hidden">
            <div className="container-app grid gap-1 py-3">
              {links.map(({ href, label }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active(href) ? 'page' : undefined}
                  className={cn('flex min-h-11 items-center rounded-lg px-4 text-sm font-bold hover:bg-sand-100', active(href) && 'bg-canal-50 text-canal-700')}>
                  {label}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
