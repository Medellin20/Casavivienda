import { z } from 'zod';

function isPhoneNumber(value: string) {
  const compact = value.replace(/[\s().-]/g, '').replace(/^00/, '+');
  return /^\+?[0-9]{4,15}$/.test(compact) && !compact.startsWith('+0');
}

const phoneError = 'Introduce un número de teléfono válido. Puedes incluir el prefijo internacional.';
const phoneInput = z.string().trim();

export const contactPhoneSchema = phoneInput.refine(isPhoneNumber, phoneError);
export const optionalContactPhoneSchema = phoneInput
  .refine((value) => value === '' || isPhoneNumber(value), phoneError)
  .optional();
