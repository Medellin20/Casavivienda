'use client';

import { InternationalPhoneField } from './international-phone-field';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import { contactSchema, type ContactInput } from '@/lib/validations/contact';
import { submitContactMessage } from '@/actions/contact';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label, FieldError } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export function ContactForm() {
  const submitting = React.useRef(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: isPending },
  } = useForm<ContactInput>({ resolver: zodResolver(contactSchema), defaultValues: { website: '', phone: '' } });

  async function onSubmit(data: ContactInput) {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const result = await submitContactMessage(data);
      if (result.success) {
        toast.success(result.message);
        reset();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error('No se pudo enviar el mensaje. Inténtelo de nuevo.');
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <input type="text" {...register('website')} className="hidden" tabIndex={-1} autoComplete="off" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Nombre</Label>
          <Input id="name" {...register('name')} />
          <FieldError message={errors.name?.message} />
        </div>
        <div>
          <Label htmlFor="email">Correo electrónico</Label>
          <Input id="email" type="email" {...register('email')} />
          <FieldError message={errors.email?.message} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">Teléfono (opcional)</Label>
          <Controller
            name="phone"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <InternationalPhoneField
                {...field}
                inputRef={ref}
                invalid={fieldState.invalid}
              />
            )}
          />
          <FieldError message={errors.phone?.message} />
        </div>
        <div>
          <Label htmlFor="subject">Tema</Label>
          <Input id="subject" {...register('subject')} />
          <FieldError message={errors.subject?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="message">Mensaje</Label>
        <Textarea id="message" rows={5} {...register('message')} />
        <FieldError message={errors.message?.message} />
      </div>

      <Button type="submit" isLoading={isPending} size="lg" className="w-full sm:w-auto">
        <Send className="h-4 w-4" />
        Enviar mensaje
      </Button>
    </form>
  );
}
