import { z } from 'zod';

export const propertyOptions = {
  price_period: [['mois', 'mois'], ['semaine', 'semaine'], ['nuit', 'nuit'], ['total', 'total']],
  transaction_type: [['Location', 'Location'], ['Vente', 'Vente']],
  property_type: [['appartement', 'Appartement'], ['maison', 'Maison'], ['villa', 'Villa'], ['studio', 'Studio'], ['terrain', 'Terrain']],
  availability: [['Sans restriction', 'Sans restriction'], ['Immédiate', 'Immédiate'], ["À partir d'une date", "À partir d'une date"]],
  rental_type: [['Longue durée', 'Longue durée'], ['Courte durée', 'Courte durée'], ['Saisonnière', 'Saisonnière']],
  hot_water: [['Électricité', 'Électricité'], ['Gaz', 'Gaz'], ['Solaire', 'Solaire'], ['Autre', 'Autre']],
  condition: [['Neuf', 'Neuf'], ['Très bon', 'Très bon'], ['Bon', 'Bon'], ['À rénover', 'À rénover']],
  building_age: ['Moins de 5 ans', '5-10 ans', '10-30 ans', '30-50 ans', 'Plus de 50 ans'].map((age) => [age, age]),
  energy_class: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((grade) => [grade, grade]),
} satisfies Record<string, [string, string][]>;

export const propertyFieldError = 'Le format de ce champ est invalide.';

function nullable<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess(
    (value) => value == null || (typeof value === 'string' && value.trim() === '') ? null : value,
    schema.nullable()
  );
}

function numeric(schema: z.ZodNumber, grouped = false) {
  return nullable(z.preprocess((value) => {
    if (typeof value !== 'string') return value;
    const input = value.trim();
    const pattern = grouped ? /^-?(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d+)?$/ : /^-?\d+(?:[.,]\d+)?$/;
    return pattern.test(input) ? Number(input.replace(/[ \u00a0\u202f]/g, '').replace(',', '.')) : value;
  }, schema.finite()));
}

function choice(field: keyof typeof propertyOptions) {
  return nullable(z.string().refine((value) => propertyOptions[field].some(([option]) => option === value)));
}

const text = nullable(z.string());
const checkbox = z.preprocess((value) => value === false ? null : value, nullable(z.literal(true)));
const integer = z.number().int().min(-2147483648).max(2147483647);

export const propertySchema = z.object({
  price: numeric(z.number().nonnegative().max(99999999.99).multipleOf(0.01), true),
  price_period: choice('price_period'),
  transaction_type: choice('transaction_type'),
  bedrooms: numeric(integer.nonnegative()),
  bathrooms: numeric(integer.nonnegative()),
  surface: numeric(z.number().nonnegative()),
  floor: numeric(integer),
  title: text,
  description: text,
  property_type: choice('property_type'),
  availability: choice('availability'),
  rental_type: choice('rental_type'),
  hot_water: choice('hot_water'),
  condition: choice('condition'),
  building_age: choice('building_age'),
  elevator: checkbox,
  furnished: checkbox,
  energy_class: choice('energy_class'),
  emissions: numeric(z.number().nonnegative()),
  address: text,
  district: text,
  sub_district: text,
  city: text,
});

export type PropertyInput = z.infer<typeof propertySchema>;
