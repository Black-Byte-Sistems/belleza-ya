import { BillingInterval, MembershipPlanCode } from '@belleza-ya/shared';
import { BRAND_NAME } from '../config/brand.js';

const INCLUIDO = [
  'Tu enlace privado (<tunegocio>.trazzo.co)',
  'Agenda para dueño-operador y todo el equipo',
  'Caja separada (Efectivo, Wompi y Nequi)',
  'Comisiones con descuento automático de Nequi personal',
  'Tienda de productos propia (perfumes, ceras, cremas, gorras) + Kardex',
  'Tarjeta de fidelidad 5 + 1 y recordatorios 24 h / 2 h / 30 d',
] as const;

const NOMBRE_PLAN: Record<MembershipPlanCode, string> = {
  [MembershipPlanCode.BASIC]: 'Plan Básico',
  [MembershipPlanCode.PRO]: 'Plan Pro',
};

const NOMBRE_INTERVALO: Record<BillingInterval, string> = {
  [BillingInterval.MONTHLY]: 'mensual',
  [BillingInterval.ANNUAL]: 'anual',
};

const INTERVALOS_TEXTO = Object.values(BillingInterval)
  .map((i) => NOMBRE_INTERVALO[i])
  .join(' o ');

const PLANES_CONTRATO = Object.values(MembershipPlanCode).map(
  (code) => `${NOMBRE_PLAN[code]} (${INTERVALOS_TEXTO})`,
);

interface PlanesSuscripcionProps {
  readonly onGoBook: () => void;
}

export function PlanesSuscripcion({ onGoBook }: PlanesSuscripcionProps) {
  return (
    <section className="hs-plans" id="planes" aria-labelledby="t-planes">
      <div className="hs-plans-grid">
        <div className="hs-plans-board hs-rev">
          <div className="hs-plans-pin" aria-hidden="true" />
          <p className="hs-plans-eyebrow">Suscripción SaaS · {BRAND_NAME}</p>
          <dl className="hs-plans-list">
            {INCLUIDO.map((item) => (
              <div key={item}>
                <dt>{item}</dt>
                <dd>Incluido</dd>
              </div>
            ))}
            <div className="is-zero">
              <dt>Comisión sobre tus ventas</dt>
              <dd>$0</dd>
            </div>
            {PLANES_CONTRATO.map((plan) => (
              <div className="is-plan" key={plan}>
                <dt>{plan}</dt>
                <dd>Por anunciar</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hs-plans-copy">
          <p className="hs-eyebrow-serif hs-rev">Planes claros</p>
          <h2 className="hs-sec-title hs-rev" id="t-planes">
            Dos planes. Sin letra pequeña.
          </h2>
          <p className="hs-sec-lead hs-rev">
            Básico y Pro con pago mensual o anual para barberías y estudios de uñas/estética. Quienes se registren en
            la lista de apertura acceden primero a tarifa de lanzamiento.
          </p>
          <p className="hs-plans-trust hs-rev">
            Si un mes no renuevas, se pausan las reservas nuevas tras los días de gracia, pero tus datos, clientes e
            historial jamás se borran.
          </p>
          <button type="button" className="hs-btn hs-btn--ink hs-rev" onClick={onGoBook}>
            Quiero probar {BRAND_NAME}
          </button>
        </div>
      </div>
    </section>
  );
}
