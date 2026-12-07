import { formatPrice } from '@/lib/utils/format';
import { propertyOptionLabel } from '@/lib/validations/property';
import type { Property } from '@/types/database';
import { getSiteUrl } from '@/lib/utils/site-url';

type EmailDetails = Record<string, string | number | null | undefined>;

function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);

  if (!year || !month || !day) return value;

  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Transforme les caractéristiques d'un logement en lignes lisibles dans les
 * alertes e-mail administrateur.
 */
export function getPropertyEmailDetails(
  property: Property,
  amenityLabels: string[]
): EmailDetails {
  const address = [
    property.address,
    [property.postal_code, property.city].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');

  return {
    Vivienda: property.title,
    'Enlace al anuncio': `${getSiteUrl()}/appartements/${property.slug}`,
    Tipo: propertyOptionLabel('property_type', property.property_type),
    Dirección: address || property.city,
    Barrio: property.district,
    Descripción: property.description || undefined,
    Precio: property.price === null ? undefined : formatPrice(property.price),
    Periodicidad: propertyOptionLabel('price_period', property.price_period),
    'Tipo de transacción': propertyOptionLabel('transaction_type', property.transaction_type),
    'Gastos mensuales': property.service_charges === null ? undefined : formatPrice(property.service_charges),
    'Depósito de garantía': property.deposit_amount === null ? undefined : formatPrice(property.deposit_amount),
    'Gastos de reserva': property.viewing_fee === null ? undefined : formatPrice(property.viewing_fee),
    Superficie: property.surface === null ? undefined : `${property.surface} m²`,
    Dormitorios: property.bedrooms,
    'Baños': property.bathrooms,
    Estancias: property.rooms,
    Planta: property.floor === null ? undefined : property.floor === 0 ? 'Planta baja' : `Planta ${property.floor}`,
    'Número de plantas': property.floors_count,
    Volumen: property.volume_m3 === null ? undefined : `${property.volume_m3} m³`,
    Contrato: property.contract_type,
    Interior: property.interior_type,
    Amueblado: property.furnished ? 'Sí' : undefined,
    'Estado de mantenimiento': propertyOptionLabel('condition', property.condition),
    Construcción: property.construction_type,
    'Año de construcción': property.construction_year,
    'Etiqueta energética': property.energy_class,
    Ascensor: property.elevator ? 'Sí' : undefined,
    Balcón: property.has_balcony ? 'Sí' : undefined,
    Terraza: property.has_terrace ? 'Sí' : undefined,
    Aparcamiento: property.has_parking ? 'Sí' : undefined,
    Garaje: property.has_garage ? 'Sí' : undefined,
    Jardín: property.has_garden ? 'Sí' : undefined,
    Equipamiento: amenityLabels.length > 0 ? amenityLabels.join(', ') : 'Sin especificar',
    'Disponible a partir del': property.available_from
      ? formatDate(property.available_from)
      : propertyOptionLabel('availability', property.availability),
    'Duración mínima del alquiler': property.minimum_stay_months
      ? `${property.minimum_stay_months} meses`
      : undefined,
  };
}
