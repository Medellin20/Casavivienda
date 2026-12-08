import type { Metadata } from 'next';
import { Accordion } from '@/components/shared/accordion';
import { FadeIn } from '@/components/ui/fade-in';

export const metadata: Metadata = {
  title: 'Preguntas frecuentes',
  description: 'Preguntas frecuentes sobre reservas, solicitudes de alquiler, garantías y reembolsos en Casavivienda.',
};

const CATEGORIES = [
  {
    title: 'Reservas',
    items: [
      {
        question: '¿Cómo solicitar una reserva?',
        answer:
          'Desde la ficha de la vivienda, elige un horario, completa tus datos y envía la solicitud de reserva. El equipo debe confirmar la cita.',
      },
      {
        question: '¿Tengo que pagar para enviar una solicitud?',
        answer:
          'Enviar la solicitud es gratis. Los gastos de reserva se indican antes del envío y se pagan antes de la visita. Consulta el formulario para conocer el importe y las condiciones de reembolso. Tras el envío, podrás consultar las instrucciones de pago disponibles.',
      },
      {
        question: '¿Puedo modificar mi solicitud?',
        answer:
          'Sí. Escribe al equipo desde el formulario de contacto e indica tu referencia.',
      },
    ],
  },
  {
    title: 'Solicitud de alquiler',
    items: [
      {
        question: '¿Qué pasa después de enviar mi solicitud de alquiler?',
        answer:
          'El equipo revisa tu expediente y te comunica su decisión y los siguientes pasos.',
      },
      {
        question: '¿Qué documentos tengo que entregar?',
        answer:
          'Dependiendo de la vivienda, se puede solicitar un documento de identidad, una prueba de ingresos y una carta de recomendación o de garantía al completar tu expediente.',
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
          Resuelve tus dudas sobre las visitas, las reservas y el expediente de alquiler.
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
