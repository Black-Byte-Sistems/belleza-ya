import { TarjetaFidelidadInteractiva } from './TarjetaFidelidadInteractiva.js';

export function FuncionesYBeneficios() {
  return (
    <section className="hs-funcs" id="funciones" aria-labelledby="t-funciones">
      <div className="hs-sec-head hs-sec-head--row">
        <div>
          <p className="hs-eyebrow-serif hs-rev">Organización y beneficios</p>
          <h2 className="hs-sec-title hs-rev" id="t-funciones">
            Lo que hace por ti, cita a cita.
          </h2>
        </div>
        <p className="hs-sec-lead hs-rev">
          Orden diario para el dueño y el equipo, más recompensas reales para que cada cliente vuelva solo a su próxima
          visita.
        </p>
      </div>

      <div className="hs-func-grid">
        <article className="hs-func-card hs-func-card--featured hs-rev">
          <span className="hs-func-kicker">Beneficio para tus clientes</span>
          <h3>Tarjeta de fidelidad 5 + 1</h3>
          <p>
            Cada cliente acumula sellos con su celular: completa 5 visitas y el 6.º corte o servicio sale gratis. Lo
            sella el especialista en silla y multiplica tus clientes recurrentes.
          </p>
          <TarjetaFidelidadInteractiva />
        </article>

        <article className="hs-func-card hs-rev">
          <span className="hs-func-kicker">01 · Agenda</span>
          <h3>Agenda sin cruces ni olvidos</h3>
          <p>
            Dos personas jamás quedan a la misma hora con el mismo especialista. Quien llega sin cita (walk-in) también
            bloquea su silla al instante.
          </p>
          <div className="hs-mini-slots" aria-hidden="true">
            <span>9:00 · Kevin</span>
            <span>10:00 · Julián</span>
            <span className="is-walkin">11:00 · Walk-in Mateo</span>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <span className="hs-func-kicker">02 · Caja</span>
          <h3>Caja que cuadra al cerrar</h3>
          <p>
            Efectivo, Wompi y Nequi separados desde cada cobro. Al terminar la jornada sabes exactamente cuánto entró y
            por qué medio.
          </p>
          <div className="hs-mini-cash" aria-hidden="true">
            <div><span>Efectivo</span><strong>$180.000</strong></div>
            <div><span>Wompi</span><strong>$95.000</strong></div>
            <div><span>Nequi</span><strong>$120.000</strong></div>
            <div className="is-sum"><span>Total · Cuadra</span><strong>$395.000</strong></div>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <span className="hs-func-kicker">03 · Equipo</span>
          <h3>Comisiones exactas + Nequi personal</h3>
          <p>
            Un porcentaje por servicios y otro por productos. Si un especialista cobró a su Nequi personal, el sistema
            lo descuenta solo de su liquidación.
          </p>
          <div className="hs-bars" aria-hidden="true">
            <div><span>Andrés</span><i style={{ width: '86%' }} /><b>50 %</b></div>
            <div><span>Valentina</span><i style={{ width: '78%' }} /><b>50 %</b></div>
            <div><span>Camilo</span><i style={{ width: '64%' }} /><b>45 %</b></div>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <span className="hs-func-kicker">04 · Tienda e Inventario</span>
          <h3>Vitrina de productos + Kardex</h3>
          <p>
            Cada negocio vende perfumes, ceras, cremas, gorras, aceites o kits desde su propio enlace con stock real.
            Cada venta descuenta inventario y avisa cuando algo se está acabando.
          </p>
          <div className="hs-shelf" aria-hidden="true">
            <div><span>Perfume Oud 100ml</span><strong>6 u. · $85.000</strong></div>
            <div><span>Gorra Street Negra</span><strong>9 u. · $48.000</strong></div>
            <div><span>Crema karité / Cera</span><strong>12 u. · $28.000</strong></div>
            <div className="is-low"><span>Bálsamo / Pomada</span><strong>2 u. · Bajo</strong></div>
          </div>
        </article>

        <article className="hs-func-card hs-rev">
          <span className="hs-func-kicker">05 · Auditoría</span>
          <h3>Reportes congelados con snapshots</h3>
          <p>
            Si mañana subes el precio del corte o del Soft Gel, los cierres y comisiones de ayer quedan congelados con
            el precio exacto del día en que se cobraron.
          </p>
          <div className="hs-snap" aria-hidden="true">
            <span>Ayer (bloqueado)<strong>$25.000</strong></span>
            <span className="is-now">Hoy<strong><s>$25.000</s> $28.000</strong></span>
          </div>
        </article>
      </div>
    </section>
  );
}
