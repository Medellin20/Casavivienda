'use client';

import { useAdminAction } from '@/lib/hooks/use-admin-action';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { ActionResult } from '@/types';

export function NotificationAction({ action, label }: { action: () => Promise<ActionResult>; label: string }) {
  const [pending, run] = useAdminAction();
  const router = useRouter();

  return (
    <Button type="button" variant="outline" size="sm" isLoading={pending} onClick={() => {
      void run(async () => {
        const result = await action();
        if (result.success) {
          toast.success(result.message);
          router.refresh();
        } else {
          toast.error(result.message);
        }
      });
    }}>
      {label}
    </Button>
  );
}
