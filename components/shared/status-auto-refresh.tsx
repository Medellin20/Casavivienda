'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';

export function StatusAutoRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const isPropertyForm = /^\/admin\/appartements\/[^/]+\/?$/.test(pathname);

  React.useEffect(() => {
    if (isPropertyForm) return;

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
  }, [isPropertyForm, router]);

  return null;
}
