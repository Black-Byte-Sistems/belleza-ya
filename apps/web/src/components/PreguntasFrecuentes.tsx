import { useState } from 'react';
import { BRAND_NAME } from '../config/brand.js';

const PREGUNTAS: readonly (readonly [string, string])[] = [
  [
    '¿Necesito una cuenta de Wompi para empezar?',
    'No. Tus clientes reservan y pagan en el local, en efectivo o por Nequi. Muy pronto podrás conectar tu propia cuenta de Wompi para cobrar anticipos en línea.',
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
    '¿Cómo lo uso en mi celular o en el computador del local?',
    'Entras desde el navegador. Si quieres tenerlo como una aplicación más, abre tu panel y toca Instalar; en iPhone, usa Compartir y luego Agregar a inicio.',
  ],
  [
    '¿Qué pasa si un mes no pago la suscripción?',
    'Se pausa el panel, pero no se borra nada. El dinero de tus clientes ya está en tu cuenta, y al renovar sigues donde ibas.',
  ],
  [
    '¿Emite factura electrónica de la DIAN?',
    'No. Lleva el control interno de tu caja, tus comisiones y tu inventario, pero no emite facturación electrónica.',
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
          <h2 className="hs-sec-title hs-rev" id="t-faq">
            Preguntas frecuentes
          </h2>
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
