import type { Property } from '@/types/database';
import { propertyOptionLabel } from '@/lib/validations/property';
import { formatDate } from '@/lib/utils/format';

const madridDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' });

export function getPropertyAvailability(property: Property) {
  if (property.status !== 'available') return null;
  if (property.available_from && property.available_from > madridDate.format(new Date())) {
    return `Disponible a partir del ${formatDate(property.available_from)}`;
  }
  return propertyOptionLabel('availability', property.availability);
}
