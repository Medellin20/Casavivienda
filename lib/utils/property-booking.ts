import type { Property } from '@/types/database';

export function getMonthlyReservationFee(property: Pick<Property, 'price' | 'price_period' | 'transaction_type'>) {
  if (property.price === null || property.price_period !== 'mois' || property.transaction_type === 'Vente') return null;
  return property.price / 2;
}
