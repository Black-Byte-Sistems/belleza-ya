import { BARBER_DEMO_URL, ESTETICA_DEMO_URL, REGISTRO_WHATSAPP } from '../config/brand.js';
import { Formulario } from './Formulario.js';

export function Cierre() {
  return (
    <section className="hs-close" id="probar" aria-labelledby="t-cierre">
      <div className="hs-close-in">
        <h2 className="hs-close-title hs-rev" id="t-cierre">
          Abre las puertas de tu local.
        </h2>
        <p className="hs-close-copy hs-rev">
          {REGISTRO_WHATSAPP
            ? 'Déjanos tus datos y te ayudamos a montar tu equipo, tus servicios, tus precios y tu enlace.'
            : 'Todavía no abrimos el registro. Mientras tanto, entra a los demos y prueba cómo se sentiría en tu local.'}
        </p>
        {REGISTRO_WHATSAPP ? (
          <Formulario />
        ) : (
          <div className="hs-close-demos hs-rev">
            <a className="hs-btn hs-btn--brass" href={BARBER_DEMO_URL}>Ver demo de barbería</a>
            <a className="hs-btn hs-btn--brass" href={ESTETICA_DEMO_URL}>Ver demo de estética</a>
          </div>
        )}
      </div>
    </section>
  );
}
