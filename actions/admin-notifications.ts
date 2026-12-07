'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { isValidAdminSessionToken } from '@/lib/auth/admin-session';
import { createAdminClient } from '@/lib/supabase/admin';
import { processReservationNotifications } from '@/lib/notifications/queue';
import { getResendDiagnostics, sendAdminAlert } from '@/lib/notifications/email';
import { ADMIN_SESSION_COOKIE } from '@/lib/utils/constants';
import type { ActionResult } from '@/types';

async function hasAdminSession() {
  try {
    return await isValidAdminSessionToken(cookies().get(ADMIN_SESSION_COOKIE)?.value);
  } catch {
    return false;
  }
}

export async function sendAdminMailTest(): Promise<ActionResult> {
  if (!(await hasAdminSession())) return { success: false, message: 'Inicie sesión como administrador.' };

  try {
    const db = createAdminClient();
    const { data, error } = await db.rpc('reserve_admin_mail_test');
    if (error) return { success: false, message: 'No se pudo comprobar el límite de envíos.' };
    if (!data) return { success: false, message: 'Espere cinco minutos entre correos de prueba.' };

    const config = getResendDiagnostics();
    if (!Object.values(config).every(Boolean)) {
      return { success: false, message: 'Revise la configuración de Resend y los destinatarios.' };
    }

    const result = await sendAdminAlert('Correo de prueba — Casavivienda', {
      Origen: 'Diagnóstico de notificaciones de Casavivienda',
      Fecha: new Intl.DateTimeFormat('es-ES', {
        dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid',
      }).format(new Date()),
    });
    if (!result.sent) {
      const code = result.providerCode ?? result.reason;
      console.error('RESEND_ADMIN_TEST_FAILED', { code });
      return { success: false, message: `Resend no aceptó el envío. Código ${code}.` };
    }
    console.info('RESEND_ADMIN_TEST_ACCEPTED', { providerId: result.providerId });
    return { success: true, message: 'Resend aceptó el correo de prueba. Compruebe la bandeja de entrada y el correo no deseado.' };
  } catch {
    return { success: false, message: 'No se pudo completar el diagnóstico.' };
  }
}

export async function retryReservationNotification(id: string): Promise<ActionResult> {
  if (!(await hasAdminSession())) return { success: false, message: 'Inicie sesión como administrador.' };
  if (!z.string().uuid().safeParse(id).success) return { success: false, message: 'Identificador no válido.' };
  try {
    const db = createAdminClient();
    const { data: job, error } = await db.from('reservation_notifications').select('attempts')
      .eq('id', id).eq('status', 'failed').is('next_attempt_at', null).maybeSingle();
    if (error || !job) return { success: false, message: 'La notificación ya no admite un reintento manual.' };

    const result = await db.from('reservation_notifications')
      .update({ status: 'pending', max_attempts: job.attempts + 5, next_attempt_at: new Date().toISOString() })
      .eq('id', id).eq('status', 'failed').eq('attempts', job.attempts).is('next_attempt_at', null)
      .select('id').maybeSingle();
    if (result.error || !result.data) return { success: false, message: 'No se pudo poner la notificación en cola.' };
    revalidatePath('/admin/notificaciones');
    return { success: true, message: 'Notificación puesta en cola.' };
  } catch {
    return { success: false, message: 'No se pudo poner la notificación en cola.' };
  }
}


export async function processPendingReservationNotifications(): Promise<ActionResult> {
  if (!(await hasAdminSession())) return { success: false, message: 'Inicie sesión como administrador.' };

  try {
    if (!Object.values(getResendDiagnostics()).every(Boolean)) {
      return { success: false, message: 'Revise la configuración de Resend y los destinatarios.' };
    }
    const result = await processReservationNotifications();
    revalidatePath('/admin/notificaciones');
    if (result.errors || result.failed) {
      return {
        success: false,
        message: `Resend aceptó ${result.accepted} aviso(s). Fallaron ${result.failed + result.errors} operación(es). Revise el historial.`,
      };
    }
    return {
      success: true,
      message: result.accepted ? `Resend aceptó ${result.accepted} aviso(s).` : 'No hay avisos listos para enviar.',
    };
  } catch {
    return { success: false, message: 'No se pudo procesar la cola de avisos.' };
  }
}
