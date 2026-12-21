import { useEffect, useRef, useState, type RefObject } from 'react';

export interface AfeitarState {
  readonly hecho: boolean;
  readonly anuncio: string;
  readonly boton: RefObject<HTMLButtonElement | null>;
  readonly reiniciar: () => void;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Press-and-hold interaction (mouse, touch, or Space/Enter):
 * drives `--p` from 0 to 1 over 1.5s directly on the board node without React re-renders per frame.
 * Releasing early eases back smoothly; reaching 1 locks the organized state and allows resetting.
 */
export function useAfeitar(
  seccion: RefObject<HTMLElement | null>,
  tablero: RefObject<HTMLDivElement | null>,
): AfeitarState {
  const boton = useRef<HTMLButtonElement>(null);
  const [hecho, setHecho] = useState(false);
  const [anuncio, setAnuncio] = useState('');
  const [resetTick, setResetTick] = useState(0);
  const porVisitante = useRef(false);

  useEffect(() => {
    seccion.current?.classList.toggle('is-clean', hecho);
  }, [hecho, seccion]);

  useEffect(() => {
    const btn = boton.current;
    const tab = tablero.current;
    if (!btn || !tab) return;

    const arco = btn.querySelector<SVGCircleElement>('.hs-shave-arc');
    const ac = new AbortController();
    const op = { signal: ac.signal };

    let p = 0;
    let pintado = -1;
    let apretando = false;
    let terminado = false;
    let raf: number | null = null;
    let ultimo = 0;

    const pintar = (): void => {
      if (Math.abs(p - pintado) > 0.002 || ((p === 0 || p === 1) && p !== pintado)) {
        pintado = p;
        tab.style.setProperty('--p', p.toFixed(4));
        if (arco) arco.style.strokeDashoffset = (126 * (1 - p)).toFixed(1);
      }
    };

    const terminar = (visitante: boolean): void => {
      terminado = true;
      p = 1;
      pintar();
      porVisitante.current = visitante;
      setHecho(true);
      if (visitante) {
        setAnuncio('Tablero en orden: agenda sin cruces por especialista y caja cuadrada.');
      }
    };

    const deshacer = (): void => {
      terminado = false;
      p = 0;
      pintado = -1;
      pintar();
      setHecho(false);
      setAnuncio('');
    };

    const bucle = (ahora: number): void => {
      const dt = Math.min(64, ahora - (ultimo || ahora));
      ultimo = ahora;
      p = apretando ? Math.min(1, p + dt / 1500) : Math.max(0, p - (dt / 850) * (0.3 + p));
      pintar();
      if (p >= 1 && !terminado) terminar(true);
      if (!terminado && (apretando || p > 0)) {
        raf = requestAnimationFrame(bucle);
      } else {
        raf = null;
        ultimo = 0;
      }
    };

    const apretar = (si: boolean): void => {
      if (terminado) return;
      apretando = si;
      btn.classList.toggle('is-pressing', si);
      if (raf === null) raf = requestAnimationFrame(bucle);
    };

    pintar();

    btn.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button) return;
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          /* Algunos navegadores móviles no permiten captura táctil */
        }
        apretar(true);
      },
      op,
    );

    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      btn.addEventListener(ev, () => apretar(false), op);
    }

    btn.addEventListener(
      'keydown',
      (e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          apretar(true);
        }
      },
      op,
    );
    btn.addEventListener(
      'keyup',
      (e) => {
        if (e.key === ' ' || e.key === 'Enter') apretar(false);
      },
      op,
    );
    btn.addEventListener('blur', () => apretar(false), op);
    btn.addEventListener('contextmenu', (e) => e.preventDefault(), op);

    const rm = window.matchMedia(REDUCED_MOTION_QUERY);
    if (rm.matches && resetTick === 0) terminar(false);
    rm.addEventListener(
      'change',
      (e) => {
        if (e.matches && !terminado) terminar(false);
        else if (!e.matches && terminado && !porVisitante.current) deshacer();
      },
      op,
    );

    return () => {
      ac.abort();
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [tablero, resetTick]);

  const reiniciar = (): void => {
    porVisitante.current = false;
    setHecho(false);
    setAnuncio('');
    setResetTick((t) => t + 1);
  };

  return { hecho, anuncio, boton, reiniciar };
}
