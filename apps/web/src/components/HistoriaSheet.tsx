import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL, publicAsset } from '../config/brand.js';

interface HistoriaSheetProps {
  readonly onGoBook: () => void;
}

export function HistoriaSheet({ onGoBook }: HistoriaSheetProps) {
  return (
    <section className="hs-story" id="historia" aria-labelledby="t-historia">
      <div>
        <p className="hs-story-label hs-rev">Nuestra historia</p>
        <h2 className="hs-story-title hs-rev" id="t-historia">
          Cero chats,
          <br />
          puro
          <br />
          oficio.
        </h2>
        <p className="hs-story-body hs-rev">
          Subes un degradado o un set de uñas a Instagram y amaneces respondiendo «¿cuánto vale?» y «¿tienes hora?».
          Con {BRAND_NAME}, cada barbería o estudio tiene su propio enlace privado: el cliente ve servicios, mapa y
          horarios libres, abona el anticipo directo a tu cuenta y vuelve a los 30 días sin que contestes un solo chat.
        </p>
        <div className="hs-story-actions hs-rev">
          <button type="button" className="hs-btn hs-btn--ink" onClick={onGoBook}>
            Crear mi enlace
          </button>
          <a className="hs-btn hs-btn--outline-ink" href={BARBER_DEMO_URL}>
            Ver barbería →
          </a>
          <a className="hs-btn hs-btn--oxblood" href={ESTETICA_DEMO_URL}>
            Ver estética →
          </a>
        </div>
      </div>

      <div className="hs-story-media hs-rev">
        <img
          src={publicAsset('media/cinema/craft-story.jpg')}
          alt="Navaja de latón, tijeras japonesas, toalla tibia y frascos sobre nogal y travertino"
          loading="lazy"
        />
      </div>
    </section>
  );
}
