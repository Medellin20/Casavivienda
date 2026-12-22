import { createClient } from '@supabase/supabase-js';
import type { Database, ReservationNotification } from '../../types/database';
import { reservationEmail } from './reservation';
import { customerReceipt } from './receipt';
import { getResendDiagnostics, sendAdminAlert, sendCustomerReceipt, type EmailAlertResult } from './resend';

export async function processReservationNotifications() {
  const config = getResendDiagnostics();
  if (!config.apiKeyConfigured || config.senderConfigured === false || config.senderValid === false) {
    console.error('RESERVATION_QUEUE_RESEND_NOT_CONFIGURED', config);
    return { accepted: 0, failed: 0, errors: 1 };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('RESERVATION_QUEUE_DATABASE_NOT_CONFIGURED');
    return { accepted: 0, failed: 0, errors: 1 };
  }

  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(2500) }) },
  });

  async function processOne() {
    const { data: jobs, error } = await db.rpc('claim_reservation_notification');
    if (error) throw new Error('claim_failed');
    const job: ReservationNotification | undefined = jobs[0];
    if (!job) return 'idle';

    let accepted = false;
    let failureCode: string | null = 'snapshot_unavailable';
    try {
      const { data, error } = await db.from('request_submissions').select('*')
        .eq('reference', job.reference).eq('source_id', job.request_id).eq('request_type', job.notification_type).maybeSingle();
      if (!error && data) {
        const email = reservationEmail(data);
        let result: EmailAlertResult;
        if (job.audience === 'customer') {
          const settings = await db.from('bank_settings').select('*').eq('id', 1).maybeSingle();
          if (settings.error) throw new Error('bank_settings_unavailable');
          const { receipt, bank } = customerReceipt(email.details, settings.data);
          const recipient = data.form_data.email;
          result = typeof recipient === 'string'
            ? await sendCustomerReceipt(recipient.trim(), data.reference, receipt, bank, `reservation-receipt/${job.id}`)
            : { sent: false, reason: 'invalid_recipient' };
        } else {
          result = await sendAdminAlert(email.subject, email.details, {
            dossierUrl: email.dossierUrl,
            idempotencyKey: `reservation-alert/${job.id}`,
          });
        }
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
    return accepted ? 'accepted' : 'failed';
  }

  // Keep each invocation bounded and allow separate jobs to wait for Resend concurrently.
  const results = await Promise.allSettled([processOne(), processOne(), processOne()]);
  const errors = results.filter((result) => result.status === 'rejected').length;
  if (errors) console.error('RESERVATION_QUEUE_INVOCATION_FAILED');

  return {
    accepted: results.filter((result) => result.status === 'fulfilled' && result.value === 'accepted').length,
    failed: results.filter((result) => result.status === 'fulfilled' && result.value === 'failed').length,
    errors,
  };
}

export async function processAfterSubmission() {
  try {
    await processReservationNotifications();
  } catch {
    console.error('RESERVATION_QUEUE_SUBMISSION_PROCESSING_FAILED');
  }
}
