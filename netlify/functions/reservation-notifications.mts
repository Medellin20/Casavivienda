import { processReservationNotifications } from '../../lib/notifications/queue';

export default async function runReservationNotifications() {
  const result = await processReservationNotifications();
  return new Response(null, { status: result.errors ? 503 : 204 });
}
