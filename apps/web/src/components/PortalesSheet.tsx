import type { RefObject } from 'react';
import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL, publicAsset } from '../config/brand.js';

const PORTALES = [
  {
    title: 'Barbería',
    caption: 'Tu cliente elige barbero, corte y hora en un portal con carácter de calle.',
    action: 'Ver demo de barbería',
    photo: publicAsset('media/hero-split/caballeros-studio.jpg'),
    href: BARBER_DEMO_URL,
    alt: 'Barbero haciendo un degradado en una barbería moderna',
  },
  {
    title: 'Uñas y estética',
    caption: 'Agenda para sesiones largas de uñas, cejas y pestañas, con un aire más delicado.',
    action: 'Ver demo de estética',
    photo: publicAsset('media/hero-split/senoritas-studio.jpg'),
    href: ESTETICA_DEMO_URL,
    alt: 'Especialista arreglando uñas en un estudio de belleza',
  },
] as const;

interface PortalesSheetProps {
  readonly cardsRef: RefObject<HTMLDivElement | null>;
}

export function PortalesSheet({ cardsRef }: PortalesSheetProps) {
  return (
    <section className="hs-portals" id="portales" aria-labelledby="t-portales">
      <div className="hs-portals-head">
        <h2 className="hs-portals-title hs-rev" id="t-portales">
          Cero chats, puro oficio.
        </h2>
        <p className="hs-sec-lead hs-rev">
          Subes un degradado o un set de uñas y amaneces respondiendo «¿cuánto vale?» y «¿tienes hora?». Con{' '}
          {BRAND_NAME}, tu negocio tiene su propio enlace: el cliente ve precios y horas libres, y reserva solo.
        </p>
      </div>

      <div className="hs-portals-grid" ref={cardsRef}>
        {PORTALES.map((item) => (
          <a key={item.title} href={item.href} className="hs-portal" data-parallax-card>
            <img className="hs-portal-img" src={item.photo} alt={item.alt} loading="lazy" />
            <span className="hs-portal-copy">
              <strong>{item.title}</strong>
              <span>{item.caption}</span>
              <em>{item.action} →</em>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
