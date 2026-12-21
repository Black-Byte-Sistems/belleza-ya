import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL } from '../config/brand.js';

export function Pie() {
  return (
    <footer className="hs-footer">
      <div className="hs-footer-in">
        <a className="hs-footer-brand" href="#inicio">
          {BRAND_NAME}
        </a>
        <div className="hs-footer-links">
          <a href="#desorden">Orden</a>
          <a href="#funciones">Fidelidad 5+1</a>
          <a href="#pagos">Pagos</a>
          <a href="#planes">Planes</a>
          <a href="#preguntas">Preguntas</a>
          <a href={BARBER_DEMO_URL}>Demo Barbería</a>
          <a href={ESTETICA_DEMO_URL}>Demo Estética</a>
        </div>
        <span className="hs-footer-legal">
          © 2026 {BRAND_NAME} · Black Byte Sistems · Pantallas y cifras ilustrativas
        </span>
      </div>
    </footer>
  );
}
