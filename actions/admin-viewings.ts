'use server';

import { revalidateStatusViews } from '@/lib/data/revalidate-status';
import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { isValidAdminSessionToken } from '@/lib/auth/admin-session';
import { recordStatusChange, logAdminAction } from '@/lib/data/history';
import { ADMIN_SESSION_COOKIE } from '@/lib/utils/constants';
import type { ActionResult } from '@/types';
import type { ViewingStatus } from '@/types/database';

export async function updateViewingStatus(
  id: string,
  status: ViewingStatus,
  adminNotes?: string
): Promise<ActionResult> {
  const token = cookies().get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await isValidAdminSessionToken(token))) {
    return { success: false, message: 'Su sesión de administración ha expirado. Inicie sesión.' };
  }

  if (!['pending', 'payment_pending', 'paid', 'confirmed', 'cancelled', 'completed'].includes(status)) {
    return { success: false, message: 'Estado de reserva no válido.' };
  }

  const supabase = createAdminClient();

  const { data: current } = await supabase.from('viewing_requests').select('status').eq('id', id).maybeSingle();
  if (!current) return { success: false, message: 'No se ha encontrado una solicitud de reserva.' };

  const { error } = await supabase
    .from('viewing_requests')
    .update({ status, ...(adminNotes !== undefined ? { admin_notes: adminNotes } : {}) })
    .eq('id', id);

  if (error) return { success: false, message: 'No se puede actualizar el estado.' };

  await recordStatusChange({
    entityType: 'viewing_request',
    entityId: id,
    fromStatus: current.status,
    toStatus: status,
    changedBy: 'admin',
  });
  await logAdminAction({ action: 'viewing.status_change', entityType: 'viewing_request', entityId: id, details: { status } });

  revalidateStatusViews();

  return { success: true, message: 'Estado de la reserva actualizado.' };
}

export async function approveViewing(viewingId: string): Promise<ActionResult> {
  return updateViewingStatus(viewingId, 'confirmed');
}
