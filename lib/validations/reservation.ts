import { z } from 'zod';
import { contactPhoneSchema } from './phone';

export const reservationSchema = z.object({
  propertyId: z.string().uuid('Identificador de vivienda no válido.'),
  firstName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.'),
  lastName: z.string().trim().min(2, 'Los apellidos deben tener al menos 2 caracteres.'),
  email: z.string().trim().email('Correo electrónico inválido.'),
  phone: contactPhoneSchema,
  desiredMoveInDate: z.string().min(1, 'Por favor, indique una fecha de entrada deseada.'),
  durationMonths: z.coerce
    .number()
    .int('Introduzca un número entero.')
    .min(1, 'La duración mínima es de un mes.')
    .max(60, 'La duración máxima es de 60 meses.'),
  occupantsCount: z.coerce.number().int('Introduzca un número entero.').min(1, 'Especifique al menos un ocupante.').max(10, 'Especifique hasta 10 ocupantes.'),
  hasPets: z.boolean().default(false),
  employmentContract: z.string().trim().min(1, 'Escriba su contrato de trabajo.'),
  monthlyIncome: z.coerce.number().min(0, 'Los ingresos deben ser un número positivo.'),
  originCity: z.string().trim().min(2, 'Indique su ciudad de origen.'),
  message: z.string().trim().max(2000, 'Su mensaje no puede exceder de 2.000 caracteres.').optional().or(z.literal('')),
});

export type ReservationInput = z.infer<typeof reservationSchema>;
