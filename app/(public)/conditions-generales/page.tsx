import type { Metadata } from 'next';
import { LegalPage } from '@/components/shared/legal-page';

export const metadata: Metadata = { title: 'Condiciones generales' };

export default function ConditionsGeneralesPage() {
  return (
    <LegalPage title="Condiciones generales de utilización" updatedAt="21 de agosto de 2026">
      <h2>Objeto</h2>
      <p>
        Estas condiciones generales regulan el uso del sitio web de Casavivienda y sus servicios de intermediación para el alquiler de apartamentos en España.
      </p>

      <h2>Reservas</h2>
      <p>
        El envío de la solicitud de reserva es gratuito. Los gastos de reserva equivalen a dos tercios del alquiler mensual y se muestran en la ficha y en el formulario correspondiente. Se abonan antes de la visita. Casavivienda debe confirmar el horario solicitado.
      </p>

      <h2>Solicitudes de alquiler</h2>
      <p>
        Puedes enviar el expediente de alquiler sin realizar un pago en ese momento. La recepción del expediente no implica la aceptación de la solicitud. Casavivienda revisa los datos y comunica los siguientes pasos. Si se ofrecen instrucciones de pago, puedes consultarlas en la pantalla de confirmación.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        Casavivienda relaciona a los inquilinos con los propietarios o administradores. El contrato de alquiler definitivo se celebra directamente entre el inquilino y el arrendador de la vivienda en cuestión.
      </p>

    </LegalPage>
  );
}
