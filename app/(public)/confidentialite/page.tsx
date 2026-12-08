import { CONTACT_EMAIL } from '@/lib/utils/constants';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/shared/legal-page';

export const metadata: Metadata = { title: 'Política de privacidad' };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Política de privacidad" updatedAt="21 de agosto de 2026">
      <h2>Datos recogidos</h2>
      <p>
        En el marco de sus solicitudes de reserva, alquiler o contacto, recopilamos su nombre, apellidos, dirección de correo electrónico, número de teléfono y, en su caso, su profesión, ingresos mensuales estimados y la información adicional que nos comunica. Para la reserva, también recopilamos su domicilio actual, la fecha de entrada deseada, la duración del alquiler y el número de ocupantes.
      </p>

      <h2>Finalidades del tratamiento</h2>
      <p>
        Estos datos se utilizan únicamente para tramitar sus solicitudes de reserva y alquiler, gestionar su expediente y contactar con usted. Si se confirma la reserva, utilizaremos los datos facilitados para preparar el contrato de alquiler.
      </p>

      <h2>Conservación de datos</h2>
      <p>
        Sus datos se conservarán durante el tiempo necesario para procesar su expediente y se archivarán de acuerdo con las obligaciones legales aplicables.
      </p>

      <h2>Sus derechos</h2>
      <p>
        En virtud del Reglamento General de Protección de Datos (RGPD), usted dispone de derechos de acceso, rectificación y supresión. Para ejercerlos, escriba a <a href={`mailto:${CONTACT_EMAIL}`} className="break-all underline">{CONTACT_EMAIL}</a>.
      </p>

      <h2>Cookies</h2>
      <p>
        El sitio guarda sus favoritos en el almacenamiento local de su navegador. No utiliza cookie de seguimiento publicitario.
      </p>
    </LegalPage>
  );
}
