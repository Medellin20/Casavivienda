import { CONTACT_EMAIL } from '@/lib/utils/constants';
import type { Metadata } from 'next';
import { Mail, MapPin, Clock } from 'lucide-react';
import { ContactForm } from '@/components/forms/contact-form';
import { FadeIn } from '@/components/ui/fade-in';

export const metadata: Metadata = {
  title: 'Contacto',
  description: 'Contacta con el equipo de Casavivienda si tienes preguntas sobre el alquiler de un apartamento en España.',
};

export default function ContactPage() {
  const info = [
    { icon: Mail, label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
    { icon: MapPin, label: 'España' },
    { icon: Clock, label: 'De lunes a viernes, de 9.00 a 18.00 horas (hora de Madrid)' },
  ];

  return (
    <div className="container-app py-14 sm:py-20">
      <FadeIn>
        <span className="text-eyebrow uppercase text-canal-600">Contáctenos</span>
        <h1 className="mt-2 text-display-sm font-extrabold text-ink-900 sm:text-display-md">
          ¿Alguna pregunta?
        </h1>
        <p className="mt-3 max-w-xl text-ink-500">
          Nuestro equipo suele responder en 48 horas laborables.
        </p>
      </FadeIn>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-5">
        <FadeIn delay={0.05} className="lg:col-span-3">
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-soft sm:p-8">
            <ContactForm />
          </div>
        </FadeIn>

        <FadeIn delay={0.1} className="lg:col-span-2">
          <div className="rounded-2xl bg-ink-950 p-6 text-white sm:p-8">
            <h2 className="text-lg font-bold">Datos de contacto</h2>
            <ul className="mt-5 space-y-4">
              {info.map((item) => (
                <li key={item.label} className="flex items-center gap-3 text-sm text-sand-200">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                    <item.icon className="h-4 w-4" />
                  </span>
                  {item.href ? (
                    <a href={item.href} className="min-w-0 break-all underline">{item.label}</a>
                  ) : item.label}
                </li>
              ))}
            </ul>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
