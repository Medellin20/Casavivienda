import { z } from 'zod';

export const refundRequestSchema = z.object({
  guaranteePaymentId: z.string().uuid(),
  reason: z.string().trim().max(2000).optional().or(z.literal('')),
  confirm: z.literal(true, {
    errorMap: () => ({ message: 'Por favor, confirme su solicitud de reembolso.' }),
  }),
});

export type RefundRequestInput = z.infer<typeof refundRequestSchema>;

export const declareTransferSchema = z.object({
  guaranteePaymentId: z.string().uuid(),
  transferDate: z.string().min(1, 'Por favor, indique la fecha de la transferencia.'),
  bankName: z.string().trim().min(2, 'Por favor, indique su banco.'),
  reference: z.string().trim().min(2, 'Por favor, indique la referencia utilizada.'),
});

export type DeclareTransferInput = z.infer<typeof declareTransferSchema>;
