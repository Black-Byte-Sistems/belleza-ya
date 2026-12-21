import { useCallback, useEffect, useRef, useState } from 'react';

export interface CameraTransform {
  readonly tx: number;
  readonly ty: number;
  readonly scale: number;
}

export interface RectBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export const IDENTITY_CAMERA: CameraTransform = { tx: 0, ty: 0, scale: 1 };

export function computeNicheCameraTransform(
  stage: RectBox,
  niche: RectBox,
  isMobile: boolean,
): CameraTransform {
  if (stage.width <= 0 || stage.height <= 0 || niche.width <= 0 || niche.height <= 0) {
    return IDENTITY_CAMERA;
  }
  const cx = niche.left - stage.left + niche.width / 2;
  const cy = niche.top - stage.top + niche.height / 2;

  const maxScaleW = (isMobile ? 0.58 : 0.31) * stage.width;
  const maxScaleH = (isMobile ? 0.44 : 0.78) * stage.height;
  const scale = Math.min(2.15, Math.max(1.12, Math.min(maxScaleW / niche.width, maxScaleH / niche.height)));

  const targetX = (isMobile ? 0.5 : 0.65) * stage.width;
  const targetY = (isMobile ? 0.28 : 0.49) * stage.height;

  return {
    tx: Math.round((targetX - cx * scale) * 10) / 10,
    ty: Math.round((targetY - cy * scale) * 10) / 10,
    scale: Math.round(scale * 1000) / 1000,
  };
}

export function useNicheCamera(count: number) {
  const stageRef = useRef<HTMLDivElement>(null);
  const nicheRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [camera, setCamera] = useState<CameraTransform>(IDENTITY_CAMERA);
  const [switching, setSwitching] = useState(false);

  const measureAndTarget = useCallback((idx: number) => {
    const stageEl = stageRef.current;
    const nicheEl = nicheRefs.current[idx];
    if (!stageEl || !nicheEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    const isMobile = stageRect.width <= 767;
    // Walk offsetParent chain to get exact untransformed position inside stage
    let offsetX = 0;
    let offsetY = 0;
    let cur: HTMLElement | null = nicheEl;
    while (cur && cur !== stageEl && !cur.classList.contains('niche-camera')) {
      offsetX += cur.offsetLeft;
      offsetY += cur.offsetTop;
      cur = cur.offsetParent as HTMLElement | null;
    }
    const box: RectBox = {
      left: stageRect.left + offsetX,
      top: stageRect.top + offsetY,
      width: nicheEl.offsetWidth,
      height: nicheEl.offsetHeight,
    };
    setCamera(computeNicheCameraTransform(stageRect, box, isMobile));
  }, []);

  const openNiche = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= count) return;
      setHoveredIdx(null);
      if (activeIdx !== null && activeIdx !== idx) {
        setSwitching(true);
        window.setTimeout(() => setSwitching(false), 380);
      }
      setActiveIdx(idx);
      measureAndTarget(idx);
    },
    [activeIdx, count, measureAndTarget],
  );

  const closeNiche = useCallback(() => {
    setActiveIdx(null);
    setCamera(IDENTITY_CAMERA);
  }, []);

  const stepNiche = useCallback(
    (delta: number) => {
      if (count <= 0) return;
      const base = activeIdx ?? 0;
      const next = (base + delta + count) % count;
      openNiche(next);
    },
    [activeIdx, count, openNiche],
  );

  useEffect(() => {
    if (activeIdx === null) return;
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeNiche();
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        stepNiche(1);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        stepNiche(-1);
      }
    };
    const onResize = (): void => measureAndTarget(activeIdx);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [activeIdx, closeNiche, measureAndTarget, stepNiche]);

  return {
    stageRef,
    nicheRefs,
    hoveredIdx,
    setHoveredIdx,
    activeIdx,
    camera,
    switching,
    openNiche,
    closeNiche,
    stepNiche,
  };
}
