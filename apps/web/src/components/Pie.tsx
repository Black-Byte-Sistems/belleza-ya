import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL } from '../config/brand.js';

export function Pie() {
  return (
    <footer className="hs-footer">
      <div className="hs-footer-in">
        <a className="hs-footer-brand" href="#inicio">
          {BRAND_NAME}
        </a>
        <div className="hs-footer-links">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#funciones">Funciones</a>
          <a href="#planes">Planes</a>
          <a href="#preguntas">Preguntas</a>
          <a href={BARBER_DEMO_URL}>Demo de barbería</a>
          <a href={ESTETICA_DEMO_URL}>Demo de estética</a>
        </div>
        <span className="hs-footer-legal">
          © 2026 {BRAND_NAME} · Black Byte Sistems · Pantallas y cifras ilustrativas
        </span>
      </div>
    </footer>
  );
}
