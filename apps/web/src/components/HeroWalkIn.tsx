import type { CSSProperties, RefObject } from 'react';
import { BARBER_DEMO_URL, BRAND_NAME, ESTETICA_DEMO_URL, publicAsset } from '../config/brand.js';

interface HeroWalkInProps {
  readonly trackRef: RefObject<HTMLElement | null>;
  readonly progress: number;
  readonly chairVisible: boolean;
  readonly isMobile: boolean;
  readonly onStepInside: () => void;
  readonly onGoBook: () => void;
  readonly onGoDemos: () => void;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function HeroWalkIn({
  trackRef,
  progress,
  chairVisible,
  isMobile,
  onStepInside,
  onGoBook,
  onGoDemos,
}: HeroWalkInProps) {
  const doorProgress = clamp01(progress / 0.56);
  const dollyProgress = clamp01((progress - 0.08) / 0.88);
  const scale = 1.18 - dollyProgress * 0.18;
  const shiftY = (1 - dollyProgress) * 2.2;
  const chairX = isMobile ? 50 - dollyProgress * 12 : 50;
  const cueOpacity = clamp01(1 - progress / 0.07);

  const stageStyle = {
    '--door-p': doorProgress.toFixed(4),
    '--chair-scale': scale.toFixed(4),
    '--chair-y': `${shiftY.toFixed(2)}%`,
    '--chair-x': `${chairX.toFixed(1)}%`,
    '--chair-ready': chairVisible ? '1' : '0',
    '--cue-op': cueOpacity.toFixed(3),
    '--cue-pe': cueOpacity > 0.04 ? 'auto' : 'none',
  } as CSSProperties;

  return (
    <section ref={trackRef} id="inicio" className="hs-hero-track" aria-labelledby="t-inicio">
      <div className="hs-hero-stage" style={stageStyle}>
        <div className="hs-chair-layer">
          <img
            className="hs-chair-img"
            src={publicAsset('media/cinema/walkin-chair.jpg')}
            alt="Barbero atendiendo en una barbería de madera oscura y latón"
            fetchPriority="high"
          />
          <div className="hs-steam" aria-hidden="true" />
        </div>

        <div className="hs-hero-grad" aria-hidden="true" />

        <div className="hs-doors" aria-hidden="true">
          <div className="hs-door hs-door--left" />
          <div className="hs-door hs-door--right" />
        </div>

        <div className="hs-sign" inert={doorProgress > 0.3}>
          <h1 className="hs-sign-title" id="t-inicio">
            Tu agenda llena y tu caja clara.
          </h1>
          <p className="hs-sign-lead">
            Reservas, cobros y comisiones para barberías y estudios de belleza.
          </p>
          <div className="hs-sign-btns">
            <button type="button" className="hs-btn hs-btn--brass" onClick={onGoBook}>
              Quiero probar {BRAND_NAME}
            </button>
            <button type="button" className="hs-btn hs-btn--ghost" onClick={onGoDemos}>
              Ver demo
            </button>
          </div>
        </div>

        <button type="button" className="hs-cue" onClick={onStepInside}>
          <span className="hs-cue-text">Desliza para entrar</span>
          <svg className="hs-cue-chev" viewBox="0 0 28 14" fill="none" aria-hidden="true">
            <path d="M2 2l12 10L26 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className={`hs-payoff${chairVisible ? ' is-visible' : ''}`} inert={!chairVisible}>
          <p className="hs-payoff-line">Tu silla está lista.</p>
          <div className="hs-payoff-btns">
            <a className="hs-btn hs-btn--brass" href={BARBER_DEMO_URL}>
              Entrar a la barbería
            </a>
            <a className="hs-btn hs-btn--ghost" href={ESTETICA_DEMO_URL}>
              Entrar al estudio
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
