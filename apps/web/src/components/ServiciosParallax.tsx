import type { RefObject } from 'react';
import {
  BARBER_DEMO_URL,
  BARBER_DISPLAY_HOST,
  ESTETICA_DEMO_URL,
  ESTETICA_DISPLAY_HOST,
  publicAsset,
} from '../config/brand.js';

interface ServiceItem {
  readonly title: string;
  readonly caption: string;
  readonly tag: string;
  readonly photo: string;
  readonly href: string;
  readonly alt: string;
}

const ITEMS: readonly ServiceItem[] = [
  {
    title: 'Barbería urbana',
    caption: 'Sillas, horarios por barbero, galería interactiva de equipo y caja en tiempo real.',
    tag: BARBER_DISPLAY_HOST,
    photo: publicAsset('media/hero-split/caballeros-studio.jpg'),
    href: BARBER_DEMO_URL,
    alt: 'Barbero ejecutando un degradado limpio en barbería moderna',
  },
  {
    title: 'Estética y uñas',
    caption: 'Agenda para sesiones largas de Soft Gel, manicure spa, cejas y pestañas sin claves.',
    tag: ESTETICA_DISPLAY_HOST,
    photo: publicAsset('media/hero-split/senoritas-studio.jpg'),
    href: ESTETICA_DEMO_URL,
    alt: 'Especialista realizando Soft Gel en estudio de piedra travertino',
  },
  {
    title: 'Anticipo 30 % directo',
    caption: 'Tu cliente abona por Wompi o Nequi QR directo a tu cuenta; quien paga, llega puntual.',
    tag: 'Wompi · Nequi · Efectivo',
    photo: publicAsset('media/hero-barberia/escena-3.jpg'),
    href: '#tarifas',
    alt: 'Estación de barbería lista para recibir al cliente puntual',
  },
  {
    title: 'Reseñas y retorno 30d',
    caption: 'Recordatorios 24 h y 2 h antes, reseña verificada al cerrar y retorno automático al mes.',
    tag: '24 h · 2 h · 30 días',
    photo: publicAsset('media/hero-estetica/escena-4.jpg'),
    href: '#apps',
    alt: 'Clienta satisfecha tras su cita lista para regresar',
  },
];

interface ServiciosParallaxProps {
  readonly cardsRef: RefObject<HTMLDivElement | null>;
}

export function ServiciosParallax({ cardsRef }: ServiciosParallaxProps) {
  return (
    <section
      ref={cardsRef}
      id="portales"
      className="hs-services"
      aria-label="Portales y pilares operativos"
    >
      {ITEMS.map((item) => (
        <a key={item.title} href={item.href} className="hs-srv-card" data-parallax-card>
          <div className="hs-srv-frame">
            <img className="hs-srv-img" src={item.photo} alt={item.alt} loading="lazy" />
            <span className="hs-srv-tag">{item.tag}</span>
          </div>
          <h3 className="hs-srv-title">{item.title}</h3>
          <p className="hs-srv-cap">{item.caption}</p>
        </a>
      ))}
    </section>
  );
}
