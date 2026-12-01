import { z } from 'zod';
import { contactPhoneSchema } from './phone';

export const viewingRequestSchema = z.object({
  propertyId: z
    .string()
    .uuid('Identificador de vivienda no válido.'),

  requestedDate: z
    .string()
    .min(1, 'Selecciona una fecha.')
    .refine(
      (value) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const selectedDate = new Date(`${value}T00:00:00`);
        selectedDate.setHours(0, 0, 0, 0);

        return selectedDate >= today;
      },
      {
        message: 'La fecha debe ser hoy o en el futuro.',
      }
    ),

  requestedTimeSlot: z
    .string()
    .min(1, 'Selecciona un horario.'),

  firstName: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.'),

  lastName: z
    .string()
    .trim()
    .min(2, 'Los apellidos deben tener al menos 2 caracteres.'),

  email: z
    .string()
    .trim()
    .email('Correo electrónico inválido.'),

  phone: contactPhoneSchema,
});

export type ViewingRequestInput = z.infer<typeof viewingRequestSchema>;