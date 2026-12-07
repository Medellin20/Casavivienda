'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  FileCheck2,
  User,
} from 'lucide-react';

import {
  viewingRequestSchema,
  type ViewingRequestInput,
} from '@/lib/validations/viewing';

import { createViewingRequest } from '@/actions/viewings';

import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label, FieldError } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

import { TIME_SLOTS } from '@/lib/utils/constants';
import { cn } from '@/lib/utils/cn';
import { formatContactPhoneInput } from '@/lib/utils/phone';
import { formatPrice } from '@/lib/utils/format';

const STEPS = [
  'Fecha y datos para el contrato',
  'Revisar solicitud',
] as const;

export function ViewingRequestForm({
  propertyId,
  propertyTitle,
  confirmationUrl,
  viewingFee,
}: {
  propertyId: string;
  propertyTitle: string;
  confirmationUrl: string;
  viewingFee: number;
}) {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [isSending, setIsSending] = React.useState(false);
  const submitting = React.useRef(false);
  const minDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ViewingRequestInput>({
    resolver: zodResolver(viewingRequestSchema),
    defaultValues: { propertyId },
    mode: 'onTouched',
  });

  const values = watch();

  const goNext = handleSubmit(async (data) => {
    if (step === 0) {
      setStep(1);
      return;
    }

    if (submitting.current) return;
    submitting.current = true;
    setIsSending(true);
    try {
      const result = await createViewingRequest(data);
      if (!result.success || !result.data) {
        toast.error(result.message || 'No se pudo enviar la solicitud.');
        return;
      }

      router.replace(`${confirmationUrl}?ref=${encodeURIComponent(result.data.reference)}`);
    } catch {
      toast.error('No se pudo enviar la solicitud. Inténtelo de nuevo.');
    } finally {
      submitting.current = false;
      setIsSending(false);
    }
  }, () => setStep(0));

  return (
    <div>
      {/* ================================
          INDICATEUR DES ÉTAPES
          ================================= */}

      <div className="mb-8 flex items-center gap-2">
        {STEPS.map((label, index) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors',

                  index < step &&
                    'bg-canal-600 text-white',

                  index === step &&
                    'bg-ink-700 text-white',

                  index > step &&
                    'bg-ink-100 text-ink-400'
                )}
              >
                {index + 1}
              </span>

              <span
                className={cn(
                  'hidden text-sm font-medium sm:block',

                  index === step
                    ? 'text-ink-900'
                    : 'text-ink-400'
                )}
              >
                {label}
              </span>
            </div>

            {index < STEPS.length - 1 && (
              <div className="h-px flex-1 bg-ink-100" />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* ================================
          FORMULAIRE
          ================================= */}

      <form onSubmit={goNext} noValidate>
        {/* =================================
            ÉTAPE 1 : DATE ET CRÉNEAU
            ================================= */}

        {step === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-ink-700">
              <CalendarClock className="h-5 w-5 text-canal-600" />

              <h3 className="font-bold">
                Fecha y hora de la visita</h3>
            </div>

            {/* DATE */}

            <div>
              <Label htmlFor="requestedDate">
                Fecha deseada para la visita</Label>

              <Input
                id="requestedDate"
                type="date"
                min={minDate}
                {...register('requestedDate')}
              />

              <FieldError
                message={errors.requestedDate?.message}
              />
            </div>

            {/* CRÉNEAU */}

            <div>
              <Label htmlFor="requestedTimeSlot">
                Franja horaria</Label>

              <Select
                id="requestedTimeSlot"
                {...register('requestedTimeSlot')}
              >
                <option value="">
                  Selecciona un horario</option>

                {TIME_SLOTS.map((slot) => (
                  <option
                    key={slot}
                    value={slot}
                  >
                    {slot}
                  </option>
                ))}
              </Select>

              <FieldError
                message={
                  errors.requestedTimeSlot?.message
                }
              />
            </div>
          </div>
        )}

        {/* =================================
            ÉTAPE 1 : COORDONNÉES
            ================================= */}

        {step === 0 && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center gap-2 text-ink-700">
              <User className="h-5 w-5 text-canal-600" />

              <h3 className="font-bold">
                Sus datos de contacto</h3>
            </div>

            {/* PRÉNOM + NOM */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="firstName">
                  Nombre</Label>

                <Input
                  id="firstName"
                  autoComplete="given-name"
                  {...register('firstName')}
                />

                <FieldError
                  message={errors.firstName?.message}
                />
              </div>

              <div>
                <Label htmlFor="lastName">
                  Apellidos</Label>

                <Input
                  id="lastName"
                  autoComplete="family-name"
                  {...register('lastName')}
                />

                <FieldError
                  message={errors.lastName?.message}
                />
              </div>
            </div>

            {/* EMAIL */}

            <div>
              <Label htmlFor="email">
                E-mail</Label>

              <Input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
              />

              <FieldError
                message={errors.email?.message}
              />
            </div>

            {/* TÉLÉPHONE */}

            <div>
              <Label htmlFor="phone">
                Teléfono</Label>

              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+34 612345678"
                {...register('phone', {
                  onBlur: (event) => {
                    const formattedPhone =
                      formatContactPhoneInput(
                        event.target.value
                      );

                    setValue(
                      'phone',
                      formattedPhone,
                      {
                        shouldDirty: true,
                        shouldValidate: true,
                      }
                    );
                  },
                })}
              />

              <FieldError
                message={errors.phone?.message}
              />
            </div>
          </div>
        )}

        {step === 0 && (
          <fieldset className="mt-8 space-y-4">
            <legend className="font-bold text-ink-700">Datos para el contrato de alquiler</legend>
            <p className="text-sm text-ink-600">
              Usaremos estos datos para preparar el contrato si se confirma su reserva.
              {' '}Consulte nuestra <Link href="/confidentialite" className="underline">política de privacidad</Link>.
            </p>
            <div>
              <Label htmlFor="currentAddress">¿Cuál es su domicilio actual?</Label>
              <Input id="currentAddress" autoComplete="street-address" maxLength={250}
                placeholder="Calle, número, código postal, localidad y país"
                {...register('currentAddress')} />
              <FieldError message={errors.currentAddress?.message} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="desiredMoveInDate">¿Cuándo desea mudarse?</Label>
                <Input id="desiredMoveInDate" type="date" min={minDate} {...register('desiredMoveInDate')} />
                <FieldError message={errors.desiredMoveInDate?.message} />
              </div>
              <div>
                <Label htmlFor="durationMonths">¿Cuántos meses desea alquilar?</Label>
                <Input id="durationMonths" type="number" min={1} max={60} {...register('durationMonths', { valueAsNumber: true })} />
                <FieldError message={errors.durationMonths?.message} />
              </div>
              <div>
                <Label htmlFor="occupantsCount">¿Cuántas personas vivirán en la vivienda?</Label>
                <Input id="occupantsCount" type="number" min={1} max={10} {...register('occupantsCount', { valueAsNumber: true })} />
                <FieldError message={errors.occupantsCount?.message} />
              </div>
            </div>
          </fieldset>
        )}

        {/* =================================
            ÉTAPE 2 : RÉCAPITULATIF ET PAIEMENT
            ================================= */}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-ink-700">
              <FileCheck2 className="h-5 w-5 text-canal-600" />

              <h3 className="font-bold">
                Resumen de su solicitud</h3>
            </div>

            <div className="space-y-2 rounded-xl border border-ink-100 bg-sand-100/60 p-4 text-sm">
              <Row
                label="Vivienda"
                value={propertyTitle}
              />

              <Row
                label="Fecha"
                value={
                  values.requestedDate || '—'
                }
              />

              <Row
                label="Horario"
                value={
                  values.requestedTimeSlot || '—'
                }
              />

              <Row
                label="Nombre"
                value={
                  `${values.firstName || ''} ${
                    values.lastName || ''
                  }`.trim() || '—'
                }
              />

              <Row
                label="E-mail"
                value={
                  values.email || '—'
                }
              />

              <Row
                label="Teléfono"
                value={
                  values.phone || '—'
                }
              />
              <Row label="Domicilio actual" value={values.currentAddress} />
              <Row label="Fecha de entrada deseada" value={values.desiredMoveInDate} />
              <Row label="Duración del alquiler" value={`${values.durationMonths} meses`} />
              <Row label="Ocupantes" value={String(values.occupantsCount)} />
            </div>

            <p className="rounded-xl bg-canal-50 p-4 text-sm leading-relaxed text-ink-600">
              Los gastos de reserva son de {formatPrice(viewingFee)} y se abonan antes de la visita. Se reembolsan íntegramente si la vivienda no le conviene después de la visita.
            </p>
          </div>
        )}

        {/* =================================
            BOUTONS DE NAVIGATION
            ================================= */}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* RETOUR */}

          <Button
            type="button"
            variant="outline"
            onClick={() => setStep(0)}
            disabled={isSending}
            className={cn(
              'w-full sm:w-auto',
              step === 0 &&
                'hidden sm:inline-flex sm:invisible'
            )}
          >
            <ArrowLeft className="h-4 w-4" />

            Volver
          </Button>

          {/* CONTINUER */}

          <Button
            type="submit"
            isLoading={isSending}
            disabled={isSending}
            className="w-full sm:w-auto"
          >
            {step === 0 ? 'Revisar solicitud' : 'Enviar solicitud de reserva'}
              <ArrowRight className="h-4 w-4" />
          </Button>

        </div>
      </form>
    </div>
  );
}

/**
 * Ligne du récapitulatif.
 */
function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-ink-400">
        {label}
      </span>

      <span className="break-words font-medium text-ink-700 sm:text-right">
        {value}
      </span>
    </div>
  );
}
