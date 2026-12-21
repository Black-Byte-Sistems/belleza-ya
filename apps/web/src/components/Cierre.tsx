import { Formulario } from './Formulario.js';

export function Cierre() {
  return (
    <section className="hs-close" id="probar" aria-labelledby="t-cierre">
      <div className="hs-close-in">
        <p className="hs-close-label hs-rev">Lista inicial</p>
        <h2 className="hs-close-title hs-rev" id="t-cierre">
          Abre tu enlace propio esta semana.
        </h2>
        <p className="hs-close-copy hs-rev">
          Configuramos tu barbería o estudio con tus especialistas, galería interactiva, precios y anticipos por Wompi o Nequi. Sin comisión sobre tus ventas.
        </p>
        <Formulario />
      </div>
    </section>
  );
}
