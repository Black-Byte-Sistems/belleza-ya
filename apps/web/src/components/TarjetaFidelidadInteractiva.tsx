import { useState } from 'react';

const SELLOS_META = 5;

export function TarjetaFidelidadInteractiva() {
  const [puestos, setPuestos] = useState(0);
  const llena = puestos >= SELLOS_META;

  const handleSellar = (): void => {
    setPuestos((prev) => (prev >= SELLOS_META ? 0 : prev + 1));
  };

  return (
    <button
      type="button"
      className={`hs-loyalty-card${llena ? ' is-full' : ''}`}
      aria-describedby="hs-loyalty-status"
      onClick={handleSellar}
    >
      <span className="hs-loyalty-head">
        <span>Tarjeta de cliente</span>
        <strong>{llena ? 'Premio listo' : `${puestos} / ${SELLOS_META}`}</strong>
      </span>

      <span className="hs-loyalty-stamps" aria-hidden="true">
        {Array.from({ length: SELLOS_META }, (_, idx) => {
          const stamped = idx < puestos;
          return (
            <span key={idx} className={`hs-stamp${stamped ? ' is-stamped' : ''}`}>
              {stamped ? '✓' : idx + 1}
            </span>
          );
        })}
        <span className={`hs-stamp hs-stamp--gift${llena ? ' is-unlocked' : ''}`}>6.ª</span>
      </span>

      <span id="hs-loyalty-status" className="hs-loyalty-status" aria-live="polite">
        {llena
          ? 'Cinco visitas: la próxima va gratis. Toca para empezar de nuevo.'
          : 'Toca la tarjeta para poner un sello'}
      </span>
    </button>
  );
}
