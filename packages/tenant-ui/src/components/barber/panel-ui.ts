const BUTTON_BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl text-center font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export const PANEL_CARD = 'rounded-2xl border border-linea bg-panel p-4 sm:p-5';
export const PANEL_ITEM = 'rounded-2xl border border-linea bg-panel p-4';
export const BTN_PRIMARY = `${BUTTON_BASE} min-h-[48px] bg-acento px-5 text-base font-bold text-tinta hover:bg-acento-hover`;
export const BTN_SECONDARY = `${BUTTON_BASE} min-h-[44px] border border-linea-fuerte bg-panel px-4 text-sm text-crema hover:border-acento`;
export const BTN_QUIET = `${BUTTON_BASE} min-h-[44px] px-3 text-sm text-suave hover:text-crema`;
export const BTN_DANGER = `${BUTTON_BASE} min-h-[44px] border border-neon-rojo bg-neon-rojo/15 px-4 text-sm text-crema hover:bg-neon-rojo/25`;
export const PANEL_FIELD =
  'min-h-[48px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-base text-crema placeholder:text-suave/70';

export function choiceClass(active: boolean): string {
  return `min-h-[44px] shrink-0 cursor-pointer rounded-xl border px-4 text-sm font-semibold transition-colors ${
    active ? 'border-acento bg-acento text-tinta' : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
  }`;
}
