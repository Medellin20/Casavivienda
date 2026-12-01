import type { Metadata } from 'next';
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
    title: 'Confianza',
    description: 'Cada anuncio es verificado por nuestro equipo antes de su publicación.',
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
    title: 'Reactividad',
    description: 'Tiempos de respuesta rápidos para no perder el alojamiento adecuado.',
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
              Su socio para alquilar en España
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
              El mercado de alquiler español puede ser complejo cuando llegas al país. Casavivienda ofrece anuncios verificados, organiza visitas y sigue cada reserva, desde la primera solicitud hasta la entrega de las llaves.
            </p>
            <p className="mt-4 leading-relaxed text-ink-500">
              Trabajamos con propietarios y administradores en Madrid, Barcelona, Valencia, Sevilla, Málaga y Alicante para ofrecer alojamiento que responda a diferentes necesidades.
            </p>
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
