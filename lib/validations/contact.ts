import { z } from 'zod';
import { optionalContactPhoneSchema } from './phone';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Por favor, indique su nombre.'),
  email: z.string().trim().email('Correo electrónico inválido.'),
  phone: optionalContactPhoneSchema,
  subject: z.string().trim().min(3, 'Por favor, indique un tema.'),
  message: z.string().trim().min(10, 'Su mensaje debe contener al menos 10 caracteres.').max(3000, 'Su mensaje no puede exceder de 3.000 caracteres.'),
  website: z.string().max(0).optional().or(z.literal('')),
});

export type ContactInput = z.infer<typeof contactSchema>;
