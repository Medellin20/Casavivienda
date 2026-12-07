import type { Property } from '@/types/database';

export function getMonthlyReservationFee(property: Pick<Property, 'price' | 'price_period' | 'transaction_type'>) {
  if (property.price === null || !Number.isFinite(property.price) || property.price <= 0 || property.price_period !== 'mois' || property.transaction_type === 'Vente') return null;
  const rentInCents = Math.round(property.price * 100);
  return Math.round(rentInCents * 2 / 3) / 100;
}
