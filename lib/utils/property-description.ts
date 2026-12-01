import { spanishLabel } from './spanish-display';
import { PROPERTY_TYPES } from './constants';
import { formatPrice } from './format';
import type { Property } from '@/types/database';
import type { PropertyInput } from '@/lib/validations/property';

type DescriptionSource = Pick<
  PropertyInput,
  | 'propertyType'
  | 'city'
  | 'neighborhood'
  | 'monthlyPrice'
  | 'serviceCharges'
  | 'depositAmount'
  | 'surfaceM2'
  | 'bedrooms'
  | 'bathrooms'
  | 'floor'
  | 'interiorType'
  | 'hasElevator'
  | 'hasBalcony'
  | 'hasTerrace'
  | 'hasParking'
  | 'hasGarage'
  | 'hasGarden'
  | 'availableFrom'
>;

const listFormat = new Intl.ListFormat('es-ES');
const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });

/** Genera una descripción a partir de las características de la vivienda. */
export function generatePropertyDescription(source: DescriptionSource, amenityLabels: string[] = []) {
  const type = PROPERTY_TYPES.find(({ value }) => value === source.propertyType)?.label ?? 'Vivienda';
  const location = source.neighborhood?.trim()
    ? `en el barrio de ${source.neighborhood.trim()}, en ${source.city}`
    : `en ${source.city}`;
  const interior = spanishLabel(source.interiorType.trim());
  const floor = source.floor === undefined
    ? ''
    : source.floor === 0 ? 'Está en la planta baja.' : `Está en la planta ${source.floor}.`;

  const rooms = listFormat.format([
    `${source.bedrooms} dormitorio${source.bedrooms === 1 ? '' : 's'}`,
    `${source.bathrooms} baño${source.bathrooms === 1 ? '' : 's'}`,
  ]);
  const features = [
    source.hasElevator && 'ascensor',
    source.hasBalcony && 'balcón',
    source.hasTerrace && 'terraza',
    source.hasParking && 'aparcamiento',
    source.hasGarage && 'garaje',
    source.hasGarden && 'jardín',
    ...amenityLabels.map((label) => spanishLabel(label.trim()).toLocaleLowerCase('es-ES')),
  ].filter((value): value is string => Boolean(value));

  const availability = source.availableFrom ? new Date(`${source.availableFrom}T00:00:00Z`) : null;

  return [
    `${type} de ${source.surfaceM2} m² ${location}. Cuenta con ${rooms}.`,
    floor,
    interior && `Mobiliario: ${interior.toLocaleLowerCase('es-ES')}.`,
    features.length > 0 && `Dispone de ${listFormat.format([...new Set(features)])}.`,
    availability && !Number.isNaN(availability.getTime()) && `Disponible a partir del ${dateFormat.format(availability)}.`,
    `El alquiler mensual es de ${formatPrice(source.monthlyPrice)}.`,
    source.serviceCharges > 0 && `Los gastos mensuales ascienden a ${formatPrice(source.serviceCharges)}.`,
    source.depositAmount > 0 && `El depósito de garantía es de ${formatPrice(source.depositAmount)}.`,
  ].filter(Boolean).join(' ');
}

export function generatePropertyDescriptionFromProperty(property: Property, amenityLabels: string[] = []) {
  return generatePropertyDescription({
    propertyType: property.property_type,
    city: property.city,
    neighborhood: property.neighborhood ?? '',
    monthlyPrice: property.monthly_price,
    serviceCharges: property.service_charges,
    depositAmount: property.deposit_amount,
    surfaceM2: property.surface_m2,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    floor: property.floor ?? undefined,
    interiorType: property.interior_type,
    hasElevator: property.has_elevator,
    hasBalcony: property.has_balcony,
    hasTerrace: property.has_terrace,
    hasParking: property.has_parking,
    hasGarage: property.has_garage,
    hasGarden: property.has_garden,
    availableFrom: property.available_from ?? '',
  }, amenityLabels);
}
