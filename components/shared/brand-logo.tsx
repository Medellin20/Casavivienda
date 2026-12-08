import Image from 'next/image';
import { cn } from '@/lib/utils/cn';

export function BrandLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white px-1.5 pr-3 text-ink-950', className)}>
      <Image
        src="/casavivienda-logo.png"
        alt=""
        width={48}
        height={48}
        priority={priority}
        className="h-10 w-10 shrink-0"
      />
      <span className="font-display text-base font-bold sm:text-lg">Casavivienda</span>
    </span>
  );
}
