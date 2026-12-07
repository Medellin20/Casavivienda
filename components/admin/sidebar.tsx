'use client';

import { BrandLogo } from '@/components/shared/brand-logo';
import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  CalendarCheck,
  Mail,
  Building2,
  PlusCircle,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Landmark,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { logoutAdmin } from '@/actions/admin-auth';

const NAV_ITEMS = [
  { href: '/admin', label: 'Panel de control', icon: LayoutDashboard, exact: true },
  { href: '/admin/appartements', label: 'Nuestras viviendas', icon: Building2 },
  { href: '/admin/appartements/nouveau', label: 'Añadir una vivienda', icon: PlusCircle },
  { href: '/admin/visites', label: 'Reservas', icon: CalendarCheck },
  { href: '/admin/garanties', label: 'Garantías', icon: ShieldCheck },
  { href: '/admin/remboursements', label: 'Reembolsos', icon: RefreshCcw },
  { href: '/admin/clients', label: 'Clientes', icon: Users },
  { href: '/admin/configuration-bancaire', label: 'Datos bancarios', icon: Landmark },
  { href: '/admin/notificaciones', label: 'Notificaciones', icon: Mail },
  { href: '/admin/parametres', label: 'Parámetros', icon: Settings },
];

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-white/10 text-white' : 'text-sand-300 hover:bg-white/5 hover:text-white'
            )}
          >
            <item.icon className="h-4.5 w-4.5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-ink-950 lg:sticky lg:top-0 lg:flex">
        <SidebarHeader />
        <NavLinks pathname={pathname} />
        <LogoutSection />
      </aside>

      {/* Topbar mobile */}
      <div className="brand-accent sticky top-0 z-40 flex w-full items-center justify-between border-b border-ink-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex min-w-0 items-center gap-2">
          <BrandLogo />
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-2 text-ink-700"
          aria-label="Abrir menú admin"
        >
          <Menu className="h-5.5 w-5.5" />
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-ink-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative flex h-full w-[min(18rem,calc(100vw-2rem))] flex-col bg-ink-950 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4">
              <SidebarHeader compact />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-sand-300 hover:bg-white/10"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            <LogoutSection />
          </div>
        </div>
      )}
    </>
  );
}

function SidebarHeader({ compact }: { compact?: boolean }) {
  return (
    <Link href="/admin" className={cn('flex items-center gap-2', !compact && 'brand-accent relative px-5 py-5')}>
      <div>
        <BrandLogo />
        <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-sand-400">Administración</p>
      </div>
    </Link>
  );
}

function LogoutSection() {
  return (
    <div className="border-t border-white/10 p-3">
      <form action={logoutAdmin}>
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-sand-300 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4.5 w-4.5" />
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
