import { BRAND_DOMAIN, BRAND_NAME } from '../config/brand.js';

const INCLUIDO: readonly { readonly texto: string; readonly pronto?: boolean }[] = [
  { texto: `Tu enlace propio: tunegocio.${BRAND_DOMAIN}` },
  { texto: 'Agenda para ti y todo tu equipo' },
  { texto: 'Caja separada por efectivo, Nequi y Wompi' },
  { texto: 'Comisiones y propinas liquidadas' },
  { texto: 'Vitrina de productos e inventario' },
  { texto: 'Tarjeta de fidelidad 5 + 1' },
  { texto: 'Anticipos en línea con Wompi', pronto: true },
  { texto: 'Recordatorios automáticos de cita', pronto: true },
];

interface PlanesSuscripcionProps {
  readonly onGoBook: () => void;
}

export function PlanesSuscripcion({ onGoBook }: PlanesSuscripcionProps) {
  return (
    <section className="hs-plans" id="planes" aria-labelledby="t-planes">
      <div className="hs-plans-grid">
        <div className="hs-plans-copy">
          <h2 className="hs-sec-title hs-rev" id="t-planes">
            Solicita tu tarifa.
          </h2>
          <p className="hs-sec-lead hs-rev">
            Hay dos planes, Básico y Pro, con pago mensual o anual. Cuéntanos cómo es tu local y te decimos cuál te
            sirve y cuánto vale.
          </p>
          <button type="button" className="hs-btn hs-btn--ink hs-rev" onClick={onGoBook}>
            Solicitar tarifa
          </button>
        </div>

        <div className="hs-plans-board hs-rev">
          <h3>Lo que trae {BRAND_NAME}</h3>
          <ul className="hs-plans-list">
            {INCLUIDO.map((item) => (
              <li key={item.texto}>
                <span>{item.texto}</span>
                {item.pronto ? <small>Muy pronto</small> : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
