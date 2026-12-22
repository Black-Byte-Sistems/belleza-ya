import { TarjetaFidelidadInteractiva } from './TarjetaFidelidadInteractiva.js';

export function FuncionesYBeneficios() {
  return (
    <section className="hs-funcs" id="funciones" aria-labelledby="t-funciones">
      <h2 className="hs-sec-title hs-rev" id="t-funciones">
        Todo el local en orden.
      </h2>

      <div className="hs-func-grid">
        <article className="hs-func-card hs-func-card--featured hs-rev">
          <h3>Clientes que vuelven: 5 visitas y la 6.ª va gratis</h3>
          <p>
            Cada visita suma un sello al celular del cliente. Tú no llevas tarjetas de cartón y él no las pierde.
          </p>
          <TarjetaFidelidadInteractiva />
        </article>

        <article className="hs-func-card hs-rev">
          <h3>Agenda sin cruces</h3>
          <p>Nadie queda a la misma hora con el mismo especialista. Quien llega sin cita también aparta su silla.</p>
          <div className="hs-mini-slots" aria-hidden="true">
            <span>9:00 · Kevin</span>
            <span>10:00 · Julián</span>
            <span className="is-walkin">11:00 · Mateo, sin cita</span>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <h3>Caja que cuadra</h3>
          <p>Cada cobro queda separado por medio de pago. Si cambias un precio, los cierres anteriores no se mueven.</p>
          <div className="hs-mini-rows" aria-hidden="true">
            <div><span>Efectivo</span><strong>$180.000</strong></div>
            <div><span>Wompi</span><strong>$95.000</strong></div>
            <div><span>Nequi</span><strong>$120.000</strong></div>
            <div className="is-sum"><span>Total del día</span><strong>$395.000</strong></div>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <h3>Comisiones sin discusiones</h3>
          <p>La propina es del barbero. Si recibió pagos en su Nequi personal, se descuentan solos al liquidar.</p>
          <div className="hs-mini-rows" aria-hidden="true">
            <div><span>Comisión de Andrés</span><strong>$90.000</strong></div>
            <div><span>Propinas</span><strong>$12.000</strong></div>
            <div><span>Nequi personal</span><strong>−$38.000</strong></div>
            <div className="is-sum"><span>Le pagas</span><strong>$64.000</strong></div>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <h3>Vitrina e inventario</h3>
          <p>Muestra perfumes, ceras o gorras en tu enlace. Cada venta descuenta existencias y te avisa si queda poco.</p>
          <div className="hs-mini-rows" aria-hidden="true">
            <div><span>Perfume 100 ml</span><strong>6 und.</strong></div>
            <div><span>Gorra negra</span><strong>9 und.</strong></div>
            <div><span>Crema de karité</span><strong>12 und.</strong></div>
            <div className="is-low"><span>Bálsamo para barba</span><strong>Quedan 2</strong></div>
          </div>
        </article>
      </div>
    </section>
  );
}
