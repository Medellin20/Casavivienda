import type { Metadata } from 'next';
import { Accordion } from '@/components/shared/accordion';
import { FadeIn } from '@/components/ui/fade-in';

export const metadata: Metadata = {
  title: 'FAQ',
  description: 'Preguntas frecuentes sobre reservas, solicitudes de alquiler, garantías y reembolsos en Casavivienda.',
};

const CATEGORIES = [
  {
    title: 'Reservas',
    items: [
      {
        question: '¿Cómo solicitar una reserva?',
        answer:
          'Desde la ficha de la vivienda, elija un horario para la visita, complete sus datos para el contrato y envíe la solicitud de reserva. Nuestro equipo se pondrá en contacto con usted para confirmar la cita.',
      },
      {
        question: '¿Tengo que pagar para enviar una solicitud?',
        answer:
          'Después del envío de su solicitud, se muestran los datos bancarios y su referencia de transferencia. Los gastos de reserva se pagan antes de la cita y se le reembolsará si el interior del alojamiento no corresponde a lo que se le ha presentado.',
      },
      {
        question: '¿Puedo modificar mi solicitud?',
        answer:
          'Sí, póngase en contacto con nuestro equipo a través del formulario de contacto indicando su referencia; le ofreceremos la mejor opción disponible.',
      },
    ],
  },
  {
    title: 'Solicitud de alquiler',
    items: [
      {
        question: '¿Qué pasa después de enviar mi solicitud de alquiler?',
        answer:
          'Nuestro equipo examina su expediente (profesión, ingresos y duración deseada), le comunica su decisión y organiza la continuación.',
      },
      {
        question: '¿Qué documentos tengo que entregar?',
        answer:
          'Dependiendo de la vivienda, se puede solicitar un documento de identidad, una prueba de ingresos y una carta de recomendación o de garantía al finalizar su expediente.',
      },
    ],
  },
  {
    title: 'Plazos',
    items: [
      {
        question: '¿En qué plazo recibiré una respuesta a mi solicitud?',
        answer:
          'Por lo general, respondemos a las solicitudes y reservas en 48 horas laborables.',
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="container-app py-14 sm:py-20">
      <FadeIn>
        <span className="text-eyebrow uppercase text-canal-600">Ayuda</span>
        <h1 className="mt-2 text-display-sm font-extrabold text-ink-900 sm:text-display-md">
          Preguntas frecuentes
        </h1>
        <p className="mt-3 max-w-xl text-ink-500">
          Todo lo que necesita saber para solicitar un alojamiento o reservar su próxima estancia.
        </p>
      </FadeIn>

      <div className="mt-12 max-w-3xl space-y-10">
        {CATEGORIES.map((category, i) => (
          <FadeIn key={category.title} delay={i * 0.05}>
            <h2 className="mb-4 text-lg font-bold text-ink-900">{category.title}</h2>
            <Accordion items={category.items} />
          </FadeIn>
        ))}
      </div>
    </div>
  );
}
