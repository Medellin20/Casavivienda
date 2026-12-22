import { CompanyDetails } from '@/components/shared/company-details';
import { CONTACT_EMAIL } from '@/lib/utils/constants';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/shared/legal-page';

export const metadata: Metadata = { title: 'Aviso legal' };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Aviso legal" updatedAt="22 de diciembre de 2026">
      <h2>Datos de la empresa</h2>
      <CompanyDetails className="space-y-3" />
      <p>Casavivienda ofrece servicios de intermediación para el alquiler de viviendas en España.</p>

      <h2>Propiedad intelectual</h2>
      <p>
        Todos los contenidos del sitio (textos, fotos, logotipo e identidad visual) están protegidos por el derecho de autor. Toda reproducción, incluso parcial, está prohibida sin autorización previa.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        Casavivienda procura publicar información precisa. No se hace responsable de posibles errores, omisiones o interrupciones temporales del servicio.
      </p>

      <h2>Contacto</h2>
      <p>Si tienes preguntas sobre este aviso legal, escribe a <a href={`mailto:${CONTACT_EMAIL}`} className="break-all underline">{CONTACT_EMAIL}</a>.</p>
      <h2 id="fotocredits">Créditos fotográficos</h2>
      <p>Las fotografías de ciudades proceden de Wikimedia Commons y se han redimensionado. La imagen de portada es una ilustración generada para Casavivienda.</p>
      <ul>
        <li>Madrid · <a href="https://commons.wikimedia.org/wiki/File:Madrid_-_Sky_Bar_360%C2%BA_(Hotel_Riu_Plaza_Espa%C3%B1a),_vistas_19.jpg">Zarateman</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.en">CC0</a></li>
        <li>Barcelona · <a href="https://commons.wikimedia.org/wiki/File:Evening_light_over_Barcelona.jpg">M McBey</a> · <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
        <li>Valencia · <a href="https://commons.wikimedia.org/wiki/File:Ciutat_de_les_Arts_i_les_Ci%C3%A8ncies_at_night,_May_2017.jpg">William Warby</a> · <a href="https://creativecommons.org/licenses/by/2.0">CC BY 2.0</a></li>
        <li>Sevilla · <a href="https://commons.wikimedia.org/wiki/File:Monumental_Plaza_de_Espa%C3%B1a_de_Sevilla_retouched.jpg">Francisco Colinet</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/es/deed.en">CC BY-SA 3.0 es</a></li>
        <li>Málaga · <a href="https://commons.wikimedia.org/wiki/File:Da_Gibralfaro_(cropped)2.jpg">Kiban</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0">CC BY-SA 3.0</a></li>
        <li>Alicante · <a href="https://commons.wikimedia.org/wiki/File:Alicante,_Spain.jpg">Bfoto.ru</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0">CC BY-SA 3.0</a></li>
      </ul>
    </LegalPage>
  );
}
