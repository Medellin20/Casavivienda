import { CONTACT_EMAIL } from '@/lib/utils/constants';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/shared/legal-page';

export const metadata: Metadata = { title: 'Política de privacidad' };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Política de privacidad" updatedAt="21 août 2026">
      <h2>Datos recogidos</h2>
      <p>
        En el marco de sus solicitudes de visita, reserva o contacto, recopilamos su nombre, apellidos, dirección de correo electrónico, número de teléfono y, en su caso, su profesión, ingresos mensuales estimados y la información adicional que nos comunica.
      </p>

      <h2>Finalidades del tratamiento</h2>
      <p>
        Estos datos se utilizan únicamente para procesar sus solicitudes de visita y reserva, para seguir su registro de alquiler y para ponerse en contacto con usted al respecto.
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
