import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

export interface ScrollController {
  readonly scrollTo: (target: string | number, duration?: number) => void;
  readonly setPaused: (paused: boolean) => void;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

export function useLenisScroll(onFrame?: (scrollY: number) => void): ScrollController {
  const lenisRef = useRef<Lenis | null>(null);
  const frameCbRef = useRef(onFrame);
  frameCbRef.current = onFrame;

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const onScroll = (): void => frameCbRef.current?.(window.scrollY);
      window.addEventListener('scroll', onScroll, { passive: true });
      frameCbRef.current?.(window.scrollY);
      return () => window.removeEventListener('scroll', onScroll);
    }

    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const loop = (time: number): void => {
      lenis.raf(time);
      frameCbRef.current?.(window.scrollY);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return {
    scrollTo: (target, duration = 2.2) => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, { duration, easing: easeOutQuart });
        return;
      }
      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: 'smooth' });
      } else {
        document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    setPaused: (paused) => {
      const lenis = lenisRef.current;
      if (!lenis) return;
      if (paused) lenis.stop();
      else lenis.start();
    },
  };
}
