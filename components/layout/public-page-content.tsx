'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export function PublicPageContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const animation = main.current?.animate?.([{ opacity: 0.72 }, { opacity: 1 }], {
      duration: 220,
      easing: 'ease-out',
    });
    return () => animation?.cancel();
  }, [pathname]);

  return <main ref={main} id="contenido" tabIndex={-1} className="flex-1">{children}</main>;
}
