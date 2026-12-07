import { createClient } from '@supabase/supabase-js';
import type { Database, ReservationNotification } from '../../types/database';
import { reservationEmail } from '../../lib/notifications/reservation';
import { sendAdminAlert, type EmailAlertResult } from '../../lib/notifications/resend';

export default async function runReservationNotifications() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('RESERVATION_QUEUE_DATABASE_NOT_CONFIGURED');
    return new Response(null, { status: 503 });
  }

  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(2500) }) },
  });

  async function processOne() {
    const { data: jobs, error } = await db.rpc('claim_reservation_notification');
    if (error) throw new Error('claim_failed');
    const job: ReservationNotification | undefined = jobs[0];
    if (!job) return;

    let accepted = false;
    let failureCode: string | null = 'snapshot_unavailable';
    try {
      const { data, error } = await db.from('request_submissions').select('*')
        .eq('reference', job.reference).eq('source_id', job.request_id).eq('request_type', job.notification_type).maybeSingle();
      if (!error && data) {
        const email = reservationEmail(data);
        const result: EmailAlertResult = await sendAdminAlert(email.subject, email.details, {
          dossierUrl: email.dossierUrl,
          idempotencyKey: `reservation-alert/${job.id}`,
        });
        accepted = result.sent;
        failureCode = result.sent ? null : result.reason;
        if (result.sent) {
          console.info('RESERVATION_NOTIFICATION_ACCEPTED', { jobId: job.id, attempt: job.attempts, providerId: result.providerId });
        } else {
          console.error('RESERVATION_NOTIFICATION_FAILED', {
            jobId: job.id, attempt: job.attempts, code: result.providerCode ?? result.reason,
          });
        }
      }
    } catch {
      // Keep exceptions and provider responses with personal information out of logs.
      failureCode = 'delivery_failed';
      console.error('RESERVATION_NOTIFICATION_FAILED', { jobId: job.id, attempt: job.attempts, code: failureCode });
    }

    if (failureCode === 'snapshot_unavailable') {
      console.error('RESERVATION_NOTIFICATION_FAILED', { jobId: job.id, attempt: job.attempts, code: failureCode });
    }
    const finished = await db.rpc('finish_reservation_notification', {
      job_id: job.id, attempt_number: job.attempts, accepted, failure_code: failureCode,
    });
    if (finished.error || !finished.data) {
      console.error('RESERVATION_QUEUE_FINISH_FAILED', { jobId: job.id, attempt: job.attempts });
      throw new Error('finish_failed');
    }
  }

  // Keep each invocation bounded and allow separate jobs to wait for Resend concurrently.
  const results = await Promise.allSettled([processOne(), processOne(), processOne()]);
  if (results.some((result) => result.status === 'rejected')) {
    console.error('RESERVATION_QUEUE_INVOCATION_FAILED');
    return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}
