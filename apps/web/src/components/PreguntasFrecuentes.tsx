import { useState } from 'react';
import { BRAND_NAME } from '../config/brand.js';

const PREGUNTAS: readonly (readonly [string, string])[] = [
  [
    '¿Necesito una cuenta de Wompi para empezar?',
    'No. Sin Wompi tus clientes reservan igual y pagan en el local en efectivo o por Nequi. Si quieres cobrar anticipos en línea, conectas tu propia cuenta de Wompi cuando quieras.',
  ],
  [
    `¿${BRAND_NAME} se queda con un porcentaje de cada corte o servicio?`,
    `No. El dinero de tus clientes va directo a tu Wompi, tu Nequi o tu caja. ${BRAND_NAME} cobra $0 de comisión sobre tus ventas; solo pagas tu suscripción.`,
  ],
  [
    '¿Cómo funciona la tarjeta de fidelidad para mis clientes?',
    'El sistema registra cada visita completada usando el celular del cliente dentro de tu local. Al llegar a 5 servicios, desbloquea el 6.º gratis para aplicarlo directamente en silla.',
  ],
  [
    '¿Mis barberos o especialistas pueden cobrar a su Nequi personal?',
    'Sí. Al cerrar la cita se marca quién recibió el Nequi y el sistema lo descuenta automáticamente de la comisión que le debes al liquidar.',
  ],
  [
    '¿Mis clientes tienen que bajar una app o crear contraseña?',
    'No. Entran a tu enlace propio desde Instagram o WhatsApp, eligen especialista y hora libre, y reservan solo con su nombre y celular.',
  ],
  [
    '¿Qué pasa si un mes no pago la suscripción?',
    'Tienes días de gracia y luego se pausa el panel operativo sin borrar nada. Tus pagos recibidos siguen en tu cuenta bancaria/Wompi; al renovar continúas exactamente donde ibas.',
  ],
  [
    '¿Funciona igual para barberías y estudios de uñas o belleza? ¿Emite factura DIAN?',
    'Sí, cada negocio recibe su portal dedicado (Barbería o Estética/Uñas) con estética, servicios y turnos propios. Lleva control interno de caja y reportes con snapshots, pero no emite facturación electrónica ante la DIAN.',
  ],
];

export function PreguntasFrecuentes() {
  const [abiertas, setAbiertas] = useState<ReadonlySet<number>>(() => new Set([0]));

  const alternar = (idx: number): void => {
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <section className="hs-faq" id="preguntas" aria-labelledby="t-faq">
      <div className="hs-faq-grid">
        <div className="hs-faq-side">
          <p className="hs-eyebrow-serif hs-rev">Preguntas frecuentes</p>
          <h2 className="hs-sec-title hs-rev" id="t-faq">
            Lo que todos preguntan.
          </h2>
          <p className="hs-sec-lead hs-rev">
            Respuestas directas sobre pagos, fidelidad, comisiones y operación diaria antes de activar tu enlace.
          </p>
        </div>

        <div className="hs-faq-list hs-rev">
          {PREGUNTAS.map(([pregunta, respuesta], idx) => {
            const open = abiertas.has(idx);
            return (
              <div key={pregunta} className={`hs-faq-item${open ? ' is-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`hs-q-${idx}`}
                    aria-expanded={open}
                    aria-controls={`hs-a-${idx}`}
                    onClick={() => alternar(idx)}
                  >
                    <span>{pregunta}</span>
                    <i aria-hidden="true" />
                  </button>
                </h3>
                <div
                  id={`hs-a-${idx}`}
                  role="region"
                  aria-labelledby={`hs-q-${idx}`}
                  className="hs-faq-panel"
                >
                  <div>
                    <p>{respuesta}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
