import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL } from '@/lib/utils/constants';
import { ShieldCheck, MapPinned, Users, Clock } from 'lucide-react';
import { FadeIn } from '@/components/ui/fade-in';
import { SectionHeading } from '@/components/ui/section-heading';

export const metadata: Metadata = {
  title: 'Quiénes somos',
  description: 'Casavivienda se especializa en alquiler de apartamentos en España.',
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Información clara',
    description: 'Consulta las características del anuncio y los gastos de reserva antes de enviar tu solicitud.',
  },
  {
    icon: MapPinned,
    title: 'Experiencia local',
    description: 'Un profundo conocimiento de los barrios de Madrid, Barcelona, Valencia y otras ciudades españolas.',
  },
  {
    icon: Users,
    title: 'Acompañamiento',
    description: 'Un seguimiento personalizado de la búsqueda hasta la mudanza.',
  },
  {
    icon: Clock,
    title: 'Seguimiento',
    description: 'Consulta el estado de tus solicitudes desde Mi cuenta.',
  },
];

export default function AProposPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-ink-950 py-20 sm:py-28">
        <div className="container-app relative">
          <FadeIn>
            <span className="text-eyebrow uppercase text-sand-300">Nuestra agencia</span>
            <h1 className="mt-3 max-w-2xl text-display-md font-extrabold text-white sm:text-display-lg">
              Casavivienda, alquiler en España
            </h1>
            <p className="mt-4 max-w-xl text-sand-200">
              Casavivienda acompaña a los particulares, profesionales y expatriados en su búsqueda de un alojamiento para alquilar en España.
            </p>
          </FadeIn>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container-app max-w-3xl">
          <FadeIn>
            <SectionHeading
              eyebrow="Nuestra misión"
              title="Simplificar el alquiler de apartamentos en España"
            />
            <p className="mt-4 leading-relaxed text-ink-500">
              Casavivienda publica viviendas, recibe solicitudes de visita y acompaña el proceso de reserva. El contrato de alquiler se firma con el arrendador.
            </p>
            <p className="mt-4 leading-relaxed text-ink-500">
              Puedes escribir a nuestro equipo para consultar una vivienda o hacer el seguimiento de tu solicitud.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-canal-700">
              <a href={`mailto:${CONTACT_EMAIL}`} className="break-all underline">{CONTACT_EMAIL}</a>
              <Link href="/mentions-legales" className="underline">Aviso legal</Link>
            </div>
          </FadeIn>
        </div>
      </section>

      <section className="border-t border-ink-100 bg-white py-16 sm:py-20">
        <div className="container-app">
          <FadeIn>
            <SectionHeading eyebrow="Nuestros valores" title="Lo que nos guía a diario" align="center" className="mx-auto" />
          </FadeIn>
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value, i) => (
              <FadeIn key={value.title} delay={i * 0.06}>
                <div className="rounded-2xl border border-ink-100 bg-white p-6 text-center shadow-soft">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-canal-50 text-canal-700">
                    <value.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-bold text-ink-900">{value.title}</h3>
                  <p className="mt-1.5 text-sm text-ink-500">{value.description}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
