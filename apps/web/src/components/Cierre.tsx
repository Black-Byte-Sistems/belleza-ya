import { Formulario } from './Formulario.js';

export function Cierre() {
  return (
    <section className="hs-close" id="probar" aria-labelledby="t-cierre">
      <div className="hs-close-in">
        <h2 className="hs-close-title hs-rev" id="t-cierre">
          Abre las puertas de tu local.
        </h2>
        <p className="hs-close-copy hs-rev">
          Déjanos tus datos y te ayudamos a montar tu equipo, tus servicios, tus precios y tu enlace.
        </p>
        <Formulario />
      </div>
    </section>
  );
}
