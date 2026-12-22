import type { PanelSection, PanelView } from '../../services/panel-nav.js';
import { choiceClass } from './panel-ui.js';

interface PanelSubNavProps {
  readonly section: PanelSection;
  readonly view: PanelView;
  readonly onOpen: (view: PanelView) => void;
}

export function PanelSubNav({ section, view, onOpen }: PanelSubNavProps) {
  if (section.views.length < 2) return null;

  if (section.id === 'business') {
    return view === 'business' ? null : (
      <button
        type="button"
        onClick={() => onOpen('business')}
        className="-my-2 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-base font-semibold text-acento-texto hover:underline"
      >
        <span aria-hidden="true">←</span> Mi negocio
      </button>
    );
  }

  return (
    <div role="group" aria-label={section.label} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {section.views.map((item) => (
        <button key={item.id} type="button" aria-pressed={item.id === view} onClick={() => onOpen(item.id)} className={choiceClass(item.id === view)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}
