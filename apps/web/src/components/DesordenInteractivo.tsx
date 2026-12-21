import { useRef, useState } from 'react';
import { BRAND_NAME } from '../config/brand.js';
import { useAfeitar } from '../hooks/useAfeitar.js';

type VerticalVista = 'barberia' | 'estetica';

interface ColumnaAgenda {
  readonly inicial: string;
  readonly nombre: string;
  readonly citas: readonly (readonly [string, string, string])[];
}

interface EscenarioOrden {
  readonly columnas: readonly ColumnaAgenda[];
  readonly caja: readonly (readonly [string, string])[];
  readonly total: string;
  readonly caos: readonly (readonly [string, string])[];
}

const ESCENARIOS: Record<VerticalVista, EscenarioOrden> = {
  barberia: {
    columnas: [
      { inicial: 'A', nombre: 'Andrés', citas: [['9:00', 'Fade clásico', 'Kevin'], ['10:00', 'Corte + barba', 'Julián'], ['11:30', 'Barba toalla', 'Mateo']] },
      { inicial: 'C', nombre: 'Camilo', citas: [['9:30', 'Corte urbano', 'Santiago'], ['10:30', 'Corte niño', 'Samuel'], ['2:00', 'Corte + barba', 'David']] },
      { inicial: 'Y', nombre: 'Yeison', citas: [['9:00', 'Perfilado', 'Óscar'], ['11:00', 'Diseño navaja', 'Brayan'], ['3:00', 'Fade', 'Felipe']] },
    ],
    caja: [['Efectivo', '$180.000'], ['Wompi', '$95.000'], ['Nequi', '$120.000']],
    total: '$395.000',
    caos: [
      ['hs-bubble b1', 'Parce, ¿tienes turno hoy?'],
      ['hs-bubble b2', '¿A qué hora me atiendes?'],
      ['hs-bubble b3 is-out', 'Ya no alcanzo a ir, perdón'],
      ['hs-bubble b4', '¿Cuánto vale corte y barba?'],
      ['hs-bubble b5 is-out', 'Llego en 10 min'],
      ['hs-note n1', 'Andrés: ¿3 cortes o 4?'],
      ['hs-note n2', 'Fiado Kevin $15.000'],
      ['hs-note n3', 'Caja: faltan $40.000'],
      ['hs-note n4', 'Dos clientes a las 3:00 pm'],
      ['hs-missed', '12 llamadas perdidas'],
    ],
  },
  estetica: {
    columnas: [
      { inicial: 'V', nombre: 'Valentina', citas: [['9:00', 'Soft Gel set', 'Laura'], ['11:00', 'Semipermanente', 'Sofía'], ['2:00', 'Retoque gel', 'Paula']] },
      { inicial: 'C', nombre: 'Camila', citas: [['9:30', 'Cejas HD', 'Mariana'], ['10:30', 'Lifting pestañas', 'Isabela'], ['1:30', 'Laminado', 'Sara']] },
      { inicial: 'D', nombre: 'Daniela', citas: [['10:00', 'Manicure spa', 'Natalia'], ['12:00', 'Pedicure spa', 'Andrea'], ['3:00', 'Nail art', 'Valeria']] },
    ],
    caja: [['Efectivo', '$145.000'], ['Wompi', '$210.000'], ['Nequi', '$195.000']],
    total: '$550.000',
    caos: [
      ['hs-bubble b1', 'Hola, ¿precio del Soft Gel?'],
      ['hs-bubble b2', '¿Tienen espacio hoy a las 4?'],
      ['hs-bubble b3 is-out', 'Ay se me olvidó la cita'],
      ['hs-bubble b4', '¿Dónde queda el estudio?'],
      ['hs-bubble b5 is-out', '¿Me das tu Nequi?'],
      ['hs-note n1', '¿Quién atendió a Laura?'],
      ['hs-note n2', 'Falta gel base #4'],
      ['hs-note n3', 'Caja: sin soporte Nequi'],
      ['hs-note n4', 'Cruce a las 11:00 am'],
      ['hs-missed', '9 DMs sin responder'],
    ],
  },
};

export function DesordenInteractivo() {
  const seccion = useRef<HTMLElement>(null);
  const tablero = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState<VerticalVista>('barberia');
  const { hecho, anuncio, boton, reiniciar } = useAfeitar(seccion, tablero);
  const data = ESCENARIOS[vista];

  return (
    <section className="hs-chaos" id="desorden" aria-labelledby="t-desorden" ref={seccion}>
      <div className="hs-chaos-head">
        <div>
          <p className="hs-eyebrow-serif hs-rev">Un sábado cualquiera</p>
          <h2 className="hs-chaos-title hs-rev" id="t-desorden">
            <span className="hs-before" aria-hidden={hecho || undefined}>
              Así se ve el <em>desorden.</em>
            </span>
            <span className="hs-after" aria-hidden={!hecho || undefined}>
              Y así se ve con <em>{BRAND_NAME}.</em>
            </span>
          </h2>
        </div>

        <div className="hs-chaos-controls hs-rev">
          <div className="hs-seg" role="tablist" aria-label="Tipo de negocio de muestra">
            <button type="button" role="tab" aria-selected={vista === 'barberia'} className={vista === 'barberia' ? 'is-active' : undefined} onClick={() => setVista('barberia')}>
              Barbería
            </button>
            <button type="button" role="tab" aria-selected={vista === 'estetica'} className={vista === 'estetica' ? 'is-active' : undefined} onClick={() => setVista('estetica')}>
              Estética y uñas
            </button>
          </div>
          {hecho ? (
            <button type="button" className="hs-reset-link" onClick={reiniciar}>
              Ver caos otra vez ↺
            </button>
          ) : null}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>

      <div className="hs-board hs-rev" ref={tablero}>
        <div className="hs-board-clean" aria-hidden="true">
          {data.columnas.map((col) => (
            <div className="hs-bcol" key={col.nombre}>
              <h3>
                <b>{col.inicial}</b>
                {col.nombre}
              </h3>
              {col.citas.map(([hora, srv, cli]) => (
                <p className="hs-bcita" key={hora}>
                  <span>{hora}</span>
                  <strong>{srv}</strong>
                  <small>{cli}</small>
                </p>
              ))}
            </div>
          ))}

          <div className="hs-bticket">
            <h3>Caja del día</h3>
            <dl>
              {data.caja.map(([medio, valor]) => (
                <div key={medio}>
                  <dt>{medio}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
              <div className="is-total">
                <dt>Total</dt>
                <dd>{data.total}</dd>
              </div>
            </dl>
            <strong className="hs-cuadra">Cuadra</strong>
          </div>
        </div>

        <div className="hs-board-mess-mask" aria-hidden="true">
          <div className="hs-board-mess">
            {data.caos.map(([cls, txt]) => (
              <span className={cls} key={txt}>
                {txt}
              </span>
            ))}
          </div>
        </div>

        <div className="hs-blade-rail" aria-hidden="true">
          <i className="hs-blade" />
        </div>

        <button
          ref={boton}
          type="button"
          className="hs-shave-btn"
          tabIndex={hecho ? -1 : 0}
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(20,24,33,.22)" strokeWidth="3.5" />
            <circle
              className="hs-shave-arc"
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="126"
              strokeDashoffset="126"
            />
          </svg>
          <span>Mantén presionado para ordenarlo</span>
        </button>
      </div>

      <div className="hs-chaos-foot">
        <p>Lo mismo que ya haces cada sábado, pero sin cruces ni plata perdida.</p>
        <span>Pantalla ilustrativa</span>
      </div>
    </section>
  );
}
