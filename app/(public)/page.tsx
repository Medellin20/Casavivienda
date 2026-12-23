import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, CalendarDays, FileText, KeyRound, Search } from 'lucide-react';
import { CityGrid } from '@/components/properties/city-grid';
import { FeaturedProperties } from '@/components/properties/featured-properties';
import { HeroSearchBar } from '@/components/properties/hero-search-bar';
import { FadeIn } from '@/components/ui/fade-in';
import { getAvailableCityCounts, getFeaturedProperties } from '@/lib/data/properties';

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Casavivienda — Alquiler de viviendas en España' },
  description: 'Encuentra tu próxima vivienda en España. Compara apartamentos, consulta los gastos de reserva y solicita una visita con Casavivienda.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    siteName: 'Casavivienda',
    url: '/',
    title: 'Casavivienda — Alquiler de viviendas en España',
    description: 'Compara viviendas, consulta los gastos de reserva y solicita una visita.',
    images: [{ url: '/mediterranean-hero.webp', width: 1536, height: 1024 }],
  },
};

const steps = [
  { icon: Search, title: 'Encuentra tu vivienda', description: 'Filtra por ciudad, tipo de vivienda, presupuesto y dormitorios.' },
  { icon: CalendarDays, title: 'Solicita una visita', description: 'Elige una fecha y consulta el importe de la reserva antes de enviar tu solicitud.' },
  { icon: FileText, title: 'Completa tu expediente', description: 'Envía tus datos para que el equipo pueda revisar la solicitud y confirmar los siguientes pasos.' },
  { icon: KeyRound, title: 'Organiza tu mudanza', description: 'Una vez firmado el contrato con el arrendador, acuerda la entrega de llaves.' },
];

export default async function HomePage() {
  const [properties, cities] = await Promise.all([getFeaturedProperties(), getAvailableCityCounts()]);

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink-900 text-white">
        <Image src="/mediterranean-hero.webp" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[58%_54%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950/95 via-ink-950/65 to-ink-950/45 sm:to-ink-950/15" />
        <div className="container-app pb-16 pt-8 sm:pb-32 sm:pt-24 lg:pb-36 lg:pt-28">
          <div className="animate-fade-up">
            <p className="mb-3 text-[11px] sm:mb-5 sm:text-xs font-bold uppercase tracking-[0.21em] text-canal-200">
              Alquiler de viviendas en España
            </p>
            <h1 className="max-w-3xl text-[clamp(2rem,9.6vw,2.8rem)] sm:text-[clamp(2.8rem,6.6vw,6.5rem)] font-medium leading-[1.02] tracking-[-0.045em]">
              Tu próximo hogar,<br /><em className="font-normal text-canal-200">en España.</em>
            </h1>
            <p className="mt-4 sm:mt-6 max-w-lg text-base leading-relaxed text-white sm:text-lg">Encuentra una vivienda a tu medida y solicita una visita desde su ficha.</p>
            <Link href="#viviendas" className="mt-4 sm:mt-7 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/60 px-5 text-sm font-bold transition-colors hover:bg-white hover:text-ink-900">
              Explorar viviendas <ArrowDown size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </section>
      <div className="container-app relative z-10 -mt-9 sm:-mt-12">
        <HeroSearchBar cities={cities.map(({ city }) => city)} />
      </div>
      {cities.length > 0 && (
        <section className="container-app pt-12 sm:pt-16" aria-labelledby="cities-title">
          <h2 id="cities-title" className="mb-6 text-display-sm sm:text-display-md">Explora por ciudad</h2>
          <CityGrid cities={cities} />
        </section>
      )}
      <FeaturedProperties properties={properties} />
      <section className="border-y border-sand-200 bg-white py-14 sm:py-24">
        <div className="container-app">
          <FadeIn>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="text-display-sm sm:text-display-md">Cómo alquilar una vivienda</h2>
              <Link href="/comment-ca-marche" className="inline-flex min-h-11 items-center gap-2 font-bold text-canal-700 hover:underline">Ver el proceso completo <ArrowRight size={16} aria-hidden /></Link>
            </div>
          </FadeIn>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <li key={title}>
                <FadeIn delay={index * 0.05} className="h-full">
                  <div className="h-full rounded-2xl border border-sand-200 bg-sand-100 p-6">
                    <Icon className="mb-5 text-canal-600" size={25} aria-hidden />
                    <h3 className="font-display text-xl font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-600">{description}</p>
                  </div>
                </FadeIn>
              </li>
            ))}
          </ol>
          <Link href="/conditions-generales" className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-canal-700 underline underline-offset-4">
            Consultar las condiciones de reserva <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
