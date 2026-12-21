import { animate, stagger } from 'animejs';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function animateComicHeroEntrance(root: HTMLElement | null): void {
  if (!root || prefersReducedMotion()) return;
  const targets = root.querySelectorAll('.hero-content > *');
  if (targets.length === 0) return;

  animate(targets, {
    translateY: [18, 0],
    opacity: [0, 1],
    duration: 580,
    delay: stagger(55),
    ease: 'outExpo',
  });
}

export function animateNumericValue(
  el: HTMLElement | null,
  fromValue: number,
  toValue: number,
  formatter: (n: number) => string,
): void {
  if (!el) return;
  if (prefersReducedMotion()) {
    el.textContent = formatter(toValue);
    return;
  }
  const state = { val: fromValue };
  animate(state, {
    val: toValue,
    duration: 420,
    ease: 'outCubic',
    onUpdate: () => {
      el.textContent = formatter(Math.round(state.val));
    },
  });
}
