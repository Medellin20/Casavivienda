import { z } from 'zod';
import { contactPhoneSchema } from './phone';
import { TIME_SLOTS } from '@/lib/utils/constants';

const futureDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Seleccione una fecha válida.').refine((value) => {
  const selected = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(selected.getTime()) || selected.toISOString().slice(0, 10) !== value) return false;

  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
  return value >= today;
}, 'Seleccione una fecha válida a partir de hoy.');

export const viewingRequestSchema = z.object({
  propertyId: z.string().uuid('Identificador de vivienda no válido.'),
  requestedDate: futureDate,
  requestedTimeSlot: z.string().refine((value) => TIME_SLOTS.some((slot) => slot === value), 'Seleccione un horario.'),
  firstName: z.string().trim().min(2, 'Introduzca su nombre.').max(80),
  lastName: z.string().trim().min(2, 'Introduzca sus apellidos.').max(120),
  email: z.string().trim().email('Introduzca un correo electrónico válido.'),
  phone: contactPhoneSchema,
  currentAddress: z.string().trim().min(8, 'Introduzca su domicilio completo.').max(250, 'Use como máximo 250 caracteres.'),
  desiredMoveInDate: futureDate,
  durationMonths: z.number({ invalid_type_error: 'Indique la duración del alquiler.' }).int('Introduzca un número entero.').min(1, 'Indique al menos un mes.').max(60, 'Indique como máximo 60 meses.'),
  occupantsCount: z.number({ invalid_type_error: 'Indique el número de ocupantes.' }).int('Introduzca un número entero.').min(1, 'Indique al menos un ocupante.').max(10, 'Indique como máximo 10 ocupantes.'),
});

export type ViewingRequestInput = z.infer<typeof viewingRequestSchema>;
