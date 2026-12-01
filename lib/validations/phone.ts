import { z } from 'zod';

export const contactPhoneSchema = z
  .string()
  .regex(/^\+(?:34|31) \d{9}$/, 'Introduce +34 o +31, seguido de 9 dígitos (ej. +34 612345678).');
export const optionalContactPhoneSchema = contactPhoneSchema.optional().or(z.literal(''));
