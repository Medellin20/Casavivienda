import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { Reservation, ViewingRequest } from '@/types/database';

type KeyedRequest<T> = Partial<T> & { submission_key: string; client_id: string; property_id: string };

/** The insert also archives the form and queues the alert through an AFTER INSERT trigger. */
export async function saveRequestSubmission(
  ...[table, row]: ['reservations', KeyedRequest<Reservation>] | ['viewing_requests', KeyedRequest<ViewingRequest>]
) {
  const supabase = createAdminClient();
  const selection = 'reference, client_id, property_id';
  const options = { onConflict: 'submission_key', ignoreDuplicates: true };
  const { data, error } = await (table === 'reservations'
    ? supabase.from(table).upsert(row, options).select(selection).maybeSingle()
    : supabase.from(table).upsert(row, options).select(selection).maybeSingle());

  if (error) throw new Error(error.code);
  if (data) return data.reference;

  const existing = await supabase.from(table).select(selection).eq('submission_key', row.submission_key).maybeSingle();
  if (existing.error || existing.data?.client_id !== row.client_id || existing.data?.property_id !== row.property_id) {
    throw new Error('submission_conflict');
  }
  return existing.data.reference;
}
