'use client';

import { useAdminAction } from '@/lib/hooks/use-admin-action';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { updateSiteSettings } from '@/actions/site-settings';
import { siteSettingsSchema, type SiteSettingsInput } from '@/lib/validations/admin';
import type { BankSettings, SiteSettings } from '@/types/database';
import { Input } from '@/components/ui/input';
import { Label, FieldError } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { updateBankSettings } from '@/actions/admin-bank';

export function SiteSettingsForm({
  settings,
  bankSettings,
}: {
  settings: Pick<SiteSettings, 'payment_link' | 'show_payment_link' | 'viewing_fee'>;
  bankSettings: BankSettings;
}) {
  const [isPending, startTransition] = useAdminAction();
  const { register, handleSubmit, formState: { errors } } = useForm<SiteSettingsInput>({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: {
      paymentLink: settings.payment_link,
      showPaymentLink: settings.show_payment_link,
      viewingFee: settings.viewing_fee,
      showOnConfirmations: bankSettings.show_on_confirmations,
    },
  });

  function onSubmit(data: SiteSettingsInput) {
    startTransition(async () => {
      const result = await updateSiteSettings(data);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success('Se registró el enlace de pago.');

      if (data.showOnConfirmations === bankSettings.show_on_confirmations) return;

      const bankResult = await updateBankSettings({
        beneficiaryName: bankSettings.beneficiary_name,
        iban: bankSettings.iban,
        bic: bankSettings.bic,
        bankName: bankSettings.bank_name,
        paymentInstructions: bankSettings.payment_instructions,
        defaultDepositAmount: bankSettings.default_deposit_amount,
        showOnConfirmations: data.showOnConfirmations,
      });
      if (!bankResult.success) toast.error(`Se registró el enlace de pago. La actualización de los datos bancarios falló: ${bankResult.message}`);
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="viewingFee">Gastos de reserva (€)</Label>
        <Input id="viewingFee" type="number" min="0" step="0.01" {...register('viewingFee')} />
        <FieldError message={errors.viewingFee?.message} />
        <p className="mt-1 text-xs text-ink-400">Este importe se aplica a las reservas de todos los apartamentos.</p>
      </div>
      <div>
        <Label htmlFor="paymentLink">Enlace de pago</Label>
        <Input id="paymentLink" type="url" {...register('paymentLink')} />
        <FieldError message={errors.paymentLink?.message} />
        <p className="mt-1 text-xs text-ink-400">Este enlace sirve para el pago de reservas y garantías.</p>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-100 bg-sand-50 p-3.5">
        <Checkbox id="showPaymentLink" {...register('showPaymentLink')} />
        <span>
          <span className="block text-sm font-semibold text-ink-800">
            Mostrar enlace de pago
          </span>
          <span className="mt-0.5 block text-xs text-ink-500">
            Mostrar el enlace de pago en las páginas de confirmación.
          </span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-100 bg-sand-50 p-3.5">
        <Checkbox id="showOnConfirmations" {...register('showOnConfirmations')} />
        <span>
          <span className="block text-sm font-semibold text-ink-800">
            Mostrar los datos bancarios en las páginas de confirmación
          </span>
          <span className="mt-0.5 block text-xs text-ink-500">
            Mostrar los datos bancarios junto al enlace de pago después de una solicitud de reserva o alquiler.
          </span>
        </span>
      </label>
      <Button type="submit" isLoading={isPending}>
        <Save className="h-4 w-4" />
        Guardar
      </Button>
    </form>
  );
}
