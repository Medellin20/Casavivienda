export function CompanyDetails({ className }: { className?: string }) {
  return (
    <dl className={className}>
      <div>
        <dt className="font-semibold">Titular del sitio</dt>
        <dd>CASA VIDA 2022, S.L.<br />NIF B72496615</dd>
      </div>
      <div>
        <dt className="font-semibold">Domicilio social</dt>
        <dd>Calle Infern d&apos;en Parera, 40, 08348 Cabrils, Barcelona, España</dd>
      </div>
      <div>
        <dt className="font-semibold">Registro Mercantil de Barcelona</dt>
        <dd>Tomo 48462, folio 20, sección 8, hoja B-584748</dd>
      </div>
    </dl>
  );
}
