import { z } from 'zod';
import { getCountries, getCountryCallingCode, isValidPhoneNumber } from 'libphonenumber-js/max';

function isPhoneNumber(value: string) {
  const compact = value.replace(/[\s().-]/g, '').replace(/^00/, '+');
  return compact.startsWith('+')
    ? isValidPhoneNumber(compact)
    : /^[0-9]{4,15}$/.test(compact);
}

const phoneError = 'Introduce un número de teléfono válido. Puedes incluir el prefijo internacional.';
const phoneInput = z.string().trim();

export const contactPhoneSchema = phoneInput.refine(isPhoneNumber, phoneError);
const callingPrefixes = new Set(getCountries().map((country) => `+${getCountryCallingCode(country)}`));

export const optionalContactPhoneSchema = phoneInput
  .transform((value) => callingPrefixes.has(value) ? '' : value)
  .refine((value) => value === '' || isPhoneNumber(value), phoneError)
  .optional();
