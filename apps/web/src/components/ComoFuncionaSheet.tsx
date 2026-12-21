import { BARBER_DISPLAY_HOST } from '../config/brand.js';

export function ComoFuncionaSheet() {
  return (
    <section className="hs-steps" id="como-funciona" aria-labelledby="t-pasos">
      <div className="hs-sec-head">
        <p className="hs-eyebrow-serif hs-rev">Cómo funciona</p>
        <h2 className="hs-sec-title hs-rev" id="t-pasos">
          Tres pasos y abres.
        </h2>
      </div>

      <div className="hs-steps-grid">
        <article className="hs-step-card hs-rev">
          <span className="hs-step-num" aria-hidden="true">01</span>
          <div className="hs-step-copy">
            <h3>Arma tu local y comisiones</h3>
            <p>
              Configuras tu horario, tus especialistas —incluido el dueño si también atiende—, servicios, precios y
              porcentaje de comisión por servicio y por producto.
            </p>
          </div>
          <div className="hs-step-preview" aria-hidden="true">
            <div className="hs-mini-bar">
              <span>Equipo en turno</span>
              <span>Ejemplo</span>
            </div>
            <ul className="hs-roster-mini">
              <li><b>A</b><span>Andrés</span><em>Serv. 50 % · Prod. 10 %</em></li>
              <li><b>V</b><span>Valentina</span><em>Serv. 50 % · Prod. 12 %</em></li>
              <li><b>C</b><span>Camilo</span><em>Serv. 45 % · Prod. 10 %</em></li>
            </ul>
            <div className="hs-mini-foot">
              <span>Lun a sáb</span>
              <span>09:00 – 19:00</span>
            </div>
          </div>
        </article>

        <article className="hs-step-card hs-rev">
          <span className="hs-step-num" aria-hidden="true">02</span>
          <div className="hs-step-copy">
            <h3>Comparte tu enlace privado</h3>
            <p>
              Pegas tu enlace en Instagram o WhatsApp. El cliente elige especialista en la galería, ve solo horas
              libres reales y reserva con su nombre y celular, sin crear cuenta.
            </p>
          </div>
          <div className="hs-step-preview" aria-hidden="true">
            <div className="hs-mini-bar">
              <span>{BARBER_DISPLAY_HOST}</span>
              <span>Sin claves</span>
            </div>
            <div className="hs-slot-chips">
              <span className="is-on">Andrés</span>
              <span>Camilo</span>
              <span>Yeison</span>
            </div>
            <div className="hs-slot-grid">
              <span className="is-off">9:00</span>
              <span>9:30</span>
              <span className="is-off">10:00</span>
              <span className="is-pick">10:30</span>
              <span>11:00</span>
              <span className="is-off">11:30</span>
            </div>
            <div className="hs-mini-cta">Reservar 10:30 · Anticipo 30 %</div>
          </div>
        </article>

        <article className="hs-step-card hs-rev">
          <span className="hs-step-num" aria-hidden="true">03</span>
          <div className="hs-step-copy">
            <h3>Cobra, sella fidelidad y cierra</h3>
            <p>
              Al terminar la cita sumas la cera, el aceite o la propina, aplicas el sello de fidelidad 5+1 y la caja
              se cuadra sola por medio de pago.
            </p>
          </div>
          <div className="hs-step-preview" aria-hidden="true">
            <div className="hs-mini-bar">
              <span>Cierre en silla</span>
              <span>Kardex auto</span>
            </div>
            <dl className="hs-mini-bill">
              <div><dt>Corte + barba</dt><dd>$38.000</dd></div>
              <div className="is-add"><dt>+ Cera mate</dt><dd>$24.000</dd></div>
              <div className="is-add"><dt>+ Propina</dt><dd>$5.000</dd></div>
              <div className="is-sum"><dt>Total</dt><dd>$67.000</dd></div>
            </dl>
            <div className="hs-slot-chips">
              <span>Efectivo</span>
              <span className="is-on">Nequi</span>
              <span>Wompi</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
