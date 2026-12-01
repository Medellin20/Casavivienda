import type { Property } from '@/types/database';
import { getSiteUrl } from '@/lib/utils/site-url';

type EmailDetails = Record<string, string | number | null | undefined>;

function formatPrice(value: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);
}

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
    Tipo: property.property_type,
    Dirección: address || property.city,
    Barrio: property.neighborhood,
    Descripción: property.description || undefined,
    'Alquiler mensual': formatPrice(property.monthly_price),
    'Gastos mensuales': formatPrice(property.service_charges),
    'Depósito de garantía': formatPrice(property.deposit_amount),
    'Gastos de visita': formatPrice(property.viewing_fee),
    Superficie: `${property.surface_m2} m²`,
    Dormitorios: property.bedrooms,
    'Baños': property.bathrooms,
    Estancias: property.rooms,
    Planta: property.floor === null ? undefined : property.floor === 0 ? 'Planta baja' : `Planta ${property.floor}`,
    'Número de plantas': property.floors_count,
    Volumen: property.volume_m3 === null ? undefined : `${property.volume_m3} m³`,
    Contrato: property.contract_type,
    Interior: property.interior_type,
    Amueblado: property.is_furnished ? 'Sí' : 'No',
    'Estado de mantenimiento': property.maintenance_condition,
    Construcción: property.construction_type,
    'Año de construcción': property.construction_year,
    'Etiqueta energética': property.energy_label,
    Ascensor: property.has_elevator ? 'Sí' : 'No',
    Balcón: property.has_balcony ? 'Sí' : 'No',
    Terraza: property.has_terrace ? 'Sí' : 'No',
    Aparcamiento: property.has_parking ? 'Sí' : 'No',
    Garaje: property.has_garage ? 'Sí' : 'No',
    Jardín: property.has_garden ? 'Sí' : 'No',
    Equipamiento: amenityLabels.length > 0 ? amenityLabels.join(', ') : 'Sin especificar',
    'Disponible a partir del': property.available_from
      ? formatDate(property.available_from)
      : 'Inmediatamente',
    'Duración mínima del alquiler': property.minimum_stay_months
      ? `${property.minimum_stay_months} meses`
      : undefined,
  };
}
