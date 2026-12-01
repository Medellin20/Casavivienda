import { z } from 'zod';

// Les champs numériques HTML vides renvoient une chaîne vide, pas undefined.
function optionalNumber(schema: z.ZodNumber) {
  return z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    schema.optional()
  );
}

export const propertySchema = z.object({
  title: z.string().trim().min(5, 'El título deberá contener al menos 5 caracteres.'),
  slug: z
    .string()
    .trim()
    .min(5, 'El slug debe contener al menos 5 caracteres.')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El slug solo debe contener minúsculas, cifras y guiones.'),
  propertyType: z.enum(['appartement', 'studio', 'maison', 'chambre', 'loft', 'duplex']),

  address: z.string().trim().optional().or(z.literal('')),
  city: z.string().trim().min(2, 'Por favor, indique la ciudad del bien.'),
  postalCode: z.string().trim().optional().or(z.literal('')),
  neighborhood: z.string().trim().optional().or(z.literal('')),
  latitude: optionalNumber(z.coerce.number().min(-90, 'La latitud debe estar comprendida entre los 90 y los 90.').max(90, 'La latitud debe estar comprendida entre los 90 y los 90.')),
  longitude: optionalNumber(z.coerce.number().min(-180, 'La longitud debe ser de 180 a 180.').max(180, 'La longitud debe ser de 180 a 180.')),

  monthlyPrice: z.coerce.number().positive('El alquiler mensual debe ser superior a 0.'),
  serviceCharges: z.coerce.number().min(0, 'Introduzca un valor positivo o cero.').default(0),
  depositAmount: z.coerce.number().min(0, 'Introduzca un valor positivo o cero.').default(0),

  surfaceM2: z.coerce.number().positive('La superficie debe ser positiva.'),
  bedrooms: z.coerce.number().int('Introduzca un número entero.').min(0, 'Introduzca un valor positivo o cero.'),
  bathrooms: z.coerce.number().int('Introduzca un número entero.').min(0, 'Introduzca un valor positivo o cero.'),
  rooms: optionalNumber(z.coerce.number().int('Introduzca un número entero.').min(0, 'Introduzca un valor positivo o cero.')),
  floor: optionalNumber(z.coerce.number().int('Introduzca un número entero.')),
  floorsCount: optionalNumber(z.coerce.number().int('Introduzca un número entero.').min(1, 'Introduzca un valor igual o superior a 1.')),
  volumeM3: optionalNumber(z.coerce.number().positive('Introduzca un valor estrictamente positivo.')),
  contractType: z.string().trim().min(2, 'Seleccione un valor.'),
  interiorType: z.string().trim().min(2, 'Seleccione un valor.'),
  maintenanceCondition: z.string().trim().min(2, 'Seleccione un valor.'),
  constructionType: z.string().trim().min(2, 'Seleccione un valor.'),
  constructionYear: optionalNumber(z.coerce.number().int('Introduzca un número entero.').min(1000, 'El año será igual o superior a 1000.').max(2200, 'El año será inferior o igual a 2200.')),
  energyLabel: z.string().trim().optional().or(z.literal('')),
  availabilityDetails: z.string().trim().max(120, 'Introduzca como máximo 120 caracteres.').optional(),
  rentalType: z.string().trim().max(120, 'Introduzca como máximo 120 caracteres.').optional(),
  orientation: z.string().trim().max(120, 'Introduzca como máximo 120 caracteres.').optional(),
  hotWater: z.string().trim().max(120, 'Introduzca como máximo 120 caracteres.').optional(),
  heating: z.string().trim().max(120, 'Introduzca como máximo 120 caracteres.').optional(),
  buildingAge: z.string().trim().max(120, 'Introduzca como máximo 120 caracteres.').optional(),
  energyConsumption: optionalNumber(z.coerce.number().finite().nonnegative('Introduzca un valor positivo o cero.')),
  emissionsLabel: z.enum(['', 'A', 'B', 'C', 'D', 'E', 'F', 'G']).optional(),
  emissionsAmount: optionalNumber(z.coerce.number().finite().nonnegative('Introduzca un valor positivo o cero.')),

  hasElevator: z.boolean().default(false),
  hasBalcony: z.boolean().default(false),
  hasTerrace: z.boolean().default(false),
  hasParking: z.boolean().default(false),
  hasGarage: z.boolean().default(false),
  hasGarden: z.boolean().default(false),
  isFurnished: z.boolean().default(false),

  availableFrom: z.string().optional().or(z.literal('')),
  minimumStayMonths: z.coerce.number().int('Introduzca un número entero.').min(1, 'Introduzca un valor igual o superior a 1.').default(12),

  status: z.enum(['draft', 'available', 'reserved', 'rented', 'unavailable']),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),

  amenityIds: z.array(z.string().uuid('ID de equipo inválido.')).default([]),
});

export type PropertyInput = z.infer<typeof propertySchema>;
