import { BARBER_DISPLAY_HOST } from '../config/brand.js';

export function ComoFuncionaSheet() {
  return (
    <section className="hs-steps" id="como-funciona" aria-labelledby="t-pasos">
      <h2 className="hs-sec-title hs-rev" id="t-pasos">
        Tres pasos y abres.
      </h2>

      <div className="hs-steps-grid">
        <article className="hs-step-card hs-rev">
          <span className="hs-step-num" aria-hidden="true">01</span>
          <div className="hs-step-copy">
            <h3>Arma tu local</h3>
            <p>
              Pones tu horario, tus servicios con precio y tu equipo con su comisión. Si tú también atiendes, entras en
              la agenda como uno más.
            </p>
          </div>
          <div className="hs-step-preview" aria-hidden="true">
            <div className="hs-mini-bar">
              <span>Equipo en turno</span>
              <span>Ejemplo</span>
            </div>
            <ul className="hs-roster-mini">
              <li><b>A</b><span>Andrés</span><em>Comisión 50 %</em></li>
              <li><b>V</b><span>Valentina</span><em>Comisión 50 %</em></li>
              <li><b>C</b><span>Camilo</span><em>Comisión 45 %</em></li>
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
            <h3>Comparte tu enlace</h3>
            <p>
              Lo pegas en Instagram o WhatsApp. El cliente elige especialista, ve solo las horas libres y reserva con
              su nombre y celular.
            </p>
          </div>
          <div className="hs-step-preview" aria-hidden="true">
            <div className="hs-mini-bar">
              <span>{BARBER_DISPLAY_HOST}</span>
              <span>Sin contraseña</span>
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
            <div className="hs-mini-cta">Reservar 10:30</div>
          </div>
        </article>

        <article className="hs-step-card hs-rev">
          <span className="hs-step-num" aria-hidden="true">03</span>
          <div className="hs-step-copy">
            <h3>Cobra y cierra caja</h3>
            <p>
              Al terminar sumas productos y propina, eliges cómo pagó y listo: la caja, la comisión y el sello quedan
              registrados.
            </p>
          </div>
          <div className="hs-step-preview" aria-hidden="true">
            <div className="hs-mini-bar">
              <span>Cobro</span>
              <span>Stock al día</span>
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
