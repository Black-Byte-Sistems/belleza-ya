import { useEffect, useRef, useState } from 'react';
import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL } from '../config/brand.js';

interface NavegacionProps {
  readonly light: boolean;
  readonly wordmarkOpacity: number;
  readonly onNavigate: (target: string) => void;
  readonly onMenuToggle: (open: boolean) => void;
}

const MENU_ITEMS = [
  { label: 'Historia', target: '#historia' },
  { label: 'Orden', target: '#desorden' },
  { label: 'Funciones', target: '#funciones' },
  { label: 'Planes', target: '#planes' },
  { label: 'Preguntas', target: '#preguntas' },
] as const;

export function Navegacion({
  light,
  wordmarkOpacity,
  onNavigate,
  onMenuToggle,
}: NavegacionProps) {
  const [open, setOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);

  const toggle = (next: boolean): void => {
    setOpen(next);
    onMenuToggle(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.key === 'Escape') {
        toggle(false);
        burgerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleNavClick = (target: string): void => {
    toggle(false);
    onNavigate(target);
  };

  return (
    <>
      <header className={`hs-nav${light ? ' is-light' : ''}${open ? ' is-open' : ''}`}>
        <button
          ref={burgerRef}
          type="button"
          className="hs-burger"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="hs-menu-overlay"
          onClick={() => toggle(!open)}
        >
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>

        <button type="button" className="hs-nav-book" onClick={() => handleNavClick('#probar')}>
          Crear enlace
        </button>

        <a
          href="#inicio"
          className="hs-wordmark"
          style={{ opacity: light || open ? 1 : wordmarkOpacity }}
          onClick={(ev) => {
            ev.preventDefault();
            handleNavClick('#inicio');
          }}
        >
          {BRAND_NAME}
        </a>
      </header>

      <nav
        id="hs-menu-overlay"
        className={`hs-menu${open ? ' is-open' : ''}`}
        aria-label="Menú principal"
        aria-hidden={!open}
      >
        <ul className="hs-menu-list">
          {MENU_ITEMS.map((item, idx) => (
            <li key={item.target} className="hs-menu-item">
              <button
                type="button"
                className="hs-menu-link"
                tabIndex={open ? 0 : -1}
                style={{ transitionDelay: open ? `${idx * 0.06}s` : '0s' }}
                onClick={() => handleNavClick(item.target)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="hs-menu-foot">
          <span>Portales demo en vivo:</span>
          <a href={BARBER_DEMO_URL} tabIndex={open ? 0 : -1}>
            Barbería La Esquina →
          </a>
          <a href={ESTETICA_DEMO_URL} tabIndex={open ? 0 : -1}>
            Atelier Luna Nails →
          </a>
        </div>
      </nav>
    </>
  );
}
