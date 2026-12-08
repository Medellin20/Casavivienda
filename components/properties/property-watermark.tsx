import Image from 'next/image';
import { cn } from '@/lib/utils/cn';

export function PropertyWatermark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn(
      'pointer-events-none absolute bottom-3 right-3 inline-flex select-none items-center gap-1 rounded-md bg-white/85 px-1.5 py-0.5 text-ink-900',
      className,
    )}>
      <Image src="/casavivienda-logo.png" alt="" width={23} height={23} draggable={false} className="h-5 w-5 object-contain" />
      <span className="font-display text-[0.6875rem] font-bold leading-none">Casavivienda</span>
    </span>
  );
}
