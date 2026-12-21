import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CALCULATOR_SPECS,
  CalculadorasRecibo,
  computeCalculatorLcd,
  formatReceiptCop,
} from '../components/CalculadorasRecibo.js';
import { Cierre } from '../components/Cierre.js';
import { ComoFuncionaSheet } from '../components/ComoFuncionaSheet.js';
import { DescargaApps } from '../components/DescargaApps.js';
import { DesordenInteractivo } from '../components/DesordenInteractivo.js';
import { FlujoPagos } from '../components/FlujoPagos.js';
import { FuncionesYBeneficios } from '../components/FuncionesYBeneficios.js';
import { HeroWalkIn } from '../components/HeroWalkIn.js';
import { HistoriaSheet } from '../components/HistoriaSheet.js';
import { Navegacion } from '../components/Navegacion.js';
import { Pie } from '../components/Pie.js';
import { PlanesSuscripcion } from '../components/PlanesSuscripcion.js';
import { PreguntasFrecuentes } from '../components/PreguntasFrecuentes.js';
import { ServiciosParallax } from '../components/ServiciosParallax.js';
import { useLenisScroll } from '../hooks/useLenisScroll.js';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export function LandingPage() {
  const heroTrackRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const pricesRef = useRef<HTMLElement>(null);

  const [heroProgress, setHeroProgress] = useState(0);
  const [chairVisible, setChairVisible] = useState(false);
  const [navLight, setNavLight] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 767 : false,
  );

  const lastProgressRef = useRef(-1);
  const lastChairRef = useRef(false);
  const lastLightRef = useRef(false);

  const updateScroll = useCallback((scrollY: number) => {
    const vh = Math.max(window.innerHeight, 1);
    const mobile = window.innerWidth <= 767;
    const walk = 1.2 * vh;
    const hold = 0.35 * vh;

    const p = clamp01(scrollY / walk);
    if (Math.abs(p - lastProgressRef.current) > 0.002) {
      lastProgressRef.current = p;
      setHeroProgress(p);
    }

    const atChair = p >= 0.88 && scrollY < walk + hold + vh;
    if (atChair !== lastChairRef.current) {
      lastChairRef.current = atChair;
      setChairVisible(atChair);
    }

    const sheetEl = sheetRef.current;
    if (sheetEl) {
      const shouldBeLight = sheetEl.getBoundingClientRect().top <= 40;
      if (shouldBeLight !== lastLightRef.current) {
        lastLightRef.current = shouldBeLight;
        setNavLight(shouldBeLight);
      }
    }

    const cardsRoot = cardsRef.current;
    if (cardsRoot) {
      const cards = cardsRoot.querySelectorAll<HTMLElement>('[data-parallax-card]');
      const unitPx = mobile ? window.innerWidth / 420 : Math.min(window.innerWidth / 1440, 1.25);
      cards.forEach((card, idx) => {
        const rect = card.getBoundingClientRect();
        const stagger = mobile ? (idx % 2) * 0.08 : idx * 0.07;
        const q = easeOutCubic(clamp01((vh - rect.top) / (0.6 * vh) - stagger));
        card.style.setProperty('--rise-y', `${((1 - q) * 160 * unitPx).toFixed(1)}px`);
        const k = clamp01((vh - rect.top) / (vh + Math.max(rect.height, 1)));
        card.style.setProperty('--par-y', `${((0.5 - k) * 0.1 * rect.height).toFixed(1)}px`);
      });
    }

    const pricesEl = pricesRef.current;
    if (pricesEl) {
      const printDist = 0.75 * vh;
      const pricesTop = pricesEl.getBoundingClientRect().top + scrollY;
      CALCULATOR_SPECS.forEach((spec, idx) => {
        const col = pricesEl.querySelector<HTMLElement>(`[data-calc-col="${idx}"]`);
        const receipt = pricesEl.querySelector<HTMLElement>(`[data-calc-receipt="${idx}"]`);
        const lcd = pricesEl.querySelector<HTMLElement>(`[data-calc-lcd="${idx}"]`);
        if (!col || !receipt || !lcd) return;

        const print = mobile
          ? clamp01((0.92 * vh - col.getBoundingClientRect().top) / (0.55 * vh))
          : clamp01(((scrollY - pricesTop) / printDist - spec.offset) / 0.88);
        receipt.style.setProperty('--print', print.toFixed(4));
        lcd.textContent = formatReceiptCop(computeCalculatorLcd(spec, print));
      });
    }
  }, []);

  const scroll = useLenisScroll(updateScroll);

  useEffect(() => {
    const onResize = (): void => {
      setIsMobile(window.innerWidth <= 767);
      updateScroll(window.scrollY);
    };
    window.addEventListener('resize', onResize);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => updateScroll(window.scrollY)).catch(() => {});
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14 },
    );
    document.querySelectorAll<HTMLElement>('.hs-rev').forEach((el) => io.observe(el));

    return () => {
      window.removeEventListener('resize', onResize);
      io.disconnect();
    };
  }, [updateScroll]);

  const scrollToPricesPrinted = (): void => {
    const pricesEl = pricesRef.current;
    if (!pricesEl) return scroll.scrollTo('#tarifas');
    const pricesTop = pricesEl.getBoundingClientRect().top + window.scrollY;
    const targetY = pricesTop + (window.innerWidth <= 767 ? 0 : 0.75 * window.innerHeight);
    scroll.scrollTo(targetY, 2.2);
  };

  const handleNavigate = (target: string): void => {
    if (target === '#tarifas') return scrollToPricesPrinted();
    if (target === '#inicio') return scroll.scrollTo(0, 1.8);
    scroll.scrollTo(target, 2.2);
  };

  const goBook = (): void => scroll.scrollTo('#probar', 2.2);

  return (
    <>
      <Navegacion
        light={navLight}
        wordmarkOpacity={clamp01((heroProgress - 0.14) / 0.1)}
        onNavigate={handleNavigate}
        onMenuToggle={scroll.setPaused}
      />

      <main id="main" tabIndex={-1}>
        <HeroWalkIn
          trackRef={heroTrackRef}
          progress={heroProgress}
          chairVisible={chairVisible}
          isMobile={isMobile}
          onStepInside={() => scroll.scrollTo(Math.round(1.22 * window.innerHeight), 1.6)}
          onGoBook={goBook}
          onGoPrices={scrollToPricesPrinted}
          onGoStory={() => scroll.scrollTo('#historia', 2.2)}
        />

        <div ref={sheetRef} className="hs-sheet">
          <HistoriaSheet onGoBook={goBook} />
          <DesordenInteractivo />
          <ServiciosParallax cardsRef={cardsRef} />
          <ComoFuncionaSheet />
          <FuncionesYBeneficios />
          <FlujoPagos />
          <CalculadorasRecibo trackRef={pricesRef} onGoBook={goBook} />
          <PlanesSuscripcion onGoBook={goBook} />
          <DescargaApps />
          <PreguntasFrecuentes />
        </div>

        <Cierre />
      </main>

      <Pie />
    </>
  );
}
