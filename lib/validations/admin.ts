import { z } from 'zod';

export const adminLoginSchema = z.object({
  password: z.string().min(1, 'Gracias por introducir la contraseña.'),
});

export const bankSettingsSchema = z.object({
  beneficiaryName: z.string().trim().min(2, 'Por favor, indique el beneficiario.'),
  iban: z.string().trim().min(10, 'IBAN inválido.'),
  bic: z.string().trim().max(20, 'BIC inválido.').optional().or(z.literal('')),
  bankName: z.string().trim().min(2, 'Por favor, indique el nombre del banco.'),
  paymentInstructions: z.string().trim().min(5, 'Por favor, indique las instrucciones de pago.'),
  defaultDepositAmount: z.coerce.number().min(0, 'El depósito de garantía debe ser positivo o nulo.'),
  showOnConfirmations: z.boolean(),
});

export type BankSettingsInput = z.infer<typeof bankSettingsSchema>;

export const siteSettingsSchema = z.object({
  paymentLink: z.string().trim().url('Introduzca un enlace de pago válido.').or(z.literal('')),
  showPaymentLink: z.boolean(),
  viewingFee: z.coerce.number().min(0, 'Los gastos de reserva deberán ser positivos o nulos.'),
  showOnConfirmations: z.boolean(),
}).refine(({ showPaymentLink, paymentLink }) => !showPaymentLink || Boolean(paymentLink), {
  path: ['paymentLink'],
  message: 'Introduzca un enlace de pago para mostrar.',
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
