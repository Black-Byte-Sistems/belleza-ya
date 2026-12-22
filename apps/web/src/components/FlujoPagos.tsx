import { BRAND_NAME } from '../config/brand.js';

const CANALES = [
  { titulo: 'Efectivo', detalle: 'Lo registras al terminar el servicio, con propina y productos.' },
  { titulo: 'Nequi', detalle: 'El cliente escanea el QR del negocio o le paga al especialista.' },
  { titulo: 'Wompi', detalle: 'Anticipos en línea a tu propia cuenta.', nota: 'Muy pronto' },
] as const;

export function FlujoPagos() {
  return (
    <section className="hs-pay" id="pagos" aria-labelledby="t-pagos">
      <div className="hs-pay-in hs-rev">
        <div>
          <h2 className="hs-sec-title" id="t-pagos">
            La plata va directo a ti.
          </h2>
          <p className="hs-sec-lead">
            {BRAND_NAME} no toca el dinero de tus citas ni cobra comisión por venta. Solo pagas tu suscripción.
          </p>
        </div>
        <dl className="hs-pay-list">
          {CANALES.map((canal) => (
            <div key={canal.titulo}>
              <dt>
                {canal.titulo}
                {'nota' in canal ? <small>{canal.nota}</small> : null}
              </dt>
              <dd>{canal.detalle}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
