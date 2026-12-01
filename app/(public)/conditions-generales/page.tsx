import type { Metadata } from 'next';
import { LegalPage } from '@/components/shared/legal-page';

export const metadata: Metadata = { title: 'Condiciones generales' };

export default function ConditionsGeneralesPage() {
  return (
    <LegalPage title="Condiciones generales de utilización" updatedAt="21 août 2026">
      <h2>Objeto</h2>
      <p>
        Estas condiciones generales regulan el uso del sitio web de Casavivienda y sus servicios de intermediación para el alquiler de apartamentos en España.
      </p>

      <h2>Solicitudes de visita</h2>
      <p>
        El envío de una solicitud de visita al sitio web es gratuito. El plazo deseado sigue sujeto a la confirmación de Casavivienda, que contacta con el cliente para organizar la cita.
      </p>

      <h2>Solicitudes de reserva</h2>
      <p>
        El envío de una solicitud de reserva no es una aceptación definitiva y no requiere ningún pago en el sitio. Casavivienda examina el expediente, comunica su decisión y organiza los siguientes pasos directamente con el cliente.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        Casavivienda relaciona a los inquilinos con los propietarios o administradores. El contrato de alquiler definitivo se celebra directamente entre el inquilino y el arrendador de la vivienda en cuestión.
      </p>

    </LegalPage>
  );
}
