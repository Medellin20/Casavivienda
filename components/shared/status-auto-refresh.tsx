'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';

export function StatusAutoRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  // Only poll status screens. Editing pages must survive tab switches without a refresh.
  const enabled = /^\/admin(?:\/(?:appartements|notificaciones|visites|reservations|garanties|remboursements|clients))?\/?$/.test(pathname)
    || /^\/appartements\/[^/]+\/(?:reserva|reserver)\/confirmation\/?$/.test(pathname)
    || pathname === '/mon-compte';

  React.useEffect(() => {
    if (!enabled) return;

    const refresh = () => router.refresh();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    const intervalId = window.setInterval(refreshWhenVisible, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refreshWhenVisible);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [enabled, router]);

  return null;
}
