import { useEffect, useRef, useState } from 'react';
import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL } from '../config/brand.js';

interface NavegacionProps {
  readonly light: boolean;
  readonly onNavigate: (target: string) => void;
  readonly onMenuToggle: (open: boolean) => void;
}

const MENU_ITEMS = [
  { label: 'Demos', target: '#portales' },
  { label: 'Cómo funciona', target: '#como-funciona' },
  { label: 'Funciones', target: '#funciones' },
  { label: 'Planes', target: '#planes' },
  { label: 'Preguntas', target: '#preguntas' },
] as const;

export function Navegacion({ light, onNavigate, onMenuToggle }: NavegacionProps) {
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
        <a
          href="#inicio"
          className="hs-wordmark"
          onClick={(ev) => {
            ev.preventDefault();
            handleNavClick('#inicio');
          }}
        >
          {BRAND_NAME}
        </a>

        <nav className="hs-nav-links" aria-label="Secciones">
          {MENU_ITEMS.map((item) => (
            <button key={item.target} type="button" onClick={() => handleNavClick(item.target)}>
              {item.label}
            </button>
          ))}
        </nav>

        <button type="button" className="hs-nav-book" onClick={() => handleNavClick('#probar')}>
          Quiero probar
        </button>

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
      </header>

      <nav
        id="hs-menu-overlay"
        className={`hs-menu${open ? ' is-open' : ''}`}
        aria-label="Menú principal"
        inert={!open}
      >
        <ul className="hs-menu-list">
          {MENU_ITEMS.map((item, idx) => (
            <li key={item.target} className="hs-menu-item">
              <button
                type="button"
                className="hs-menu-link"
                style={{ transitionDelay: open ? `${idx * 0.06}s` : '0s' }}
                onClick={() => handleNavClick(item.target)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="hs-menu-foot">
          <a href={BARBER_DEMO_URL}>Demo de barbería →</a>
          <a href={ESTETICA_DEMO_URL}>Demo de estética →</a>
        </div>
      </nav>
    </>
  );
}
