import { BRAND_NAME } from '../config/brand.js';

const CANALES = [
  {
    titulo: 'Wompi (en línea)',
    etiqueta: 'Anticipo 30 % o pago total',
    detalle: 'Conectas tu propia cuenta para cobrar anticipos al reservar. Quien paga antes, llega puntual. Es opcional.',
  },
  {
    titulo: 'Nequi con QR',
    etiqueta: 'Local o especialista',
    detalle: 'El cliente escanea y paga directo. Sirve el Nequi del negocio o el personal del barbero/estilista, descontándose de su comisión.',
  },
  {
    titulo: 'Efectivo en sitio',
    etiqueta: 'Caja inmediata',
    detalle: 'Se registra al cerrar el servicio en silla junto con propinas y productos, dejando la caja cuadrada al centavo.',
  },
] as const;

export function FlujoPagos() {
  return (
    <section className="hs-pay" id="pagos" aria-labelledby="t-pagos">
      <div className="hs-sec-head hs-sec-head--row">
        <div>
          <p className="hs-eyebrow-serif hs-rev">Pagos directos</p>
          <h2 className="hs-sec-title hs-rev" id="t-pagos">
            La plata va directo a ti.
          </h2>
        </div>
        <p className="hs-sec-lead hs-rev">
          {BRAND_NAME} nunca retiene el dinero de tus citas. Entra directo a tu Wompi, tu Nequi o tu caja; nosotros
          solo cobramos tu suscripción, con $0 de comisión sobre tus ventas.
        </p>
      </div>

      <div className="hs-pay-flow hs-rev">
        <div className="hs-pay-node">
          <span>Origen</span>
          <strong>Tu cliente</strong>
        </div>

        <div className="hs-pay-lanes">
          {CANALES.map((canal) => (
            <article key={canal.titulo} className="hs-pay-lane">
              <div className="hs-pay-lane-head">
                <h3>{canal.titulo}</h3>
                <span>{canal.etiqueta}</span>
              </div>
              <p>{canal.detalle}</p>
            </article>
          ))}
        </div>

        <div className="hs-pay-node hs-pay-node--dest">
          <span>0 % comisión</span>
          <strong>Tu negocio</strong>
        </div>
      </div>

      <p className="hs-pay-note hs-rev">
        Respaldo total: como el dinero entra a tu cuenta bancaria o Wompi, siempre conservas comprobante de cada abono
        incluso si tu membresía vence mientras renuevas.
      </p>
    </section>
  );
}
