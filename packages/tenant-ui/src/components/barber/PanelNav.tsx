import type { PanelSection, PanelSectionId, PanelView } from '../../services/panel-nav.js';

interface PanelNavProps {
  readonly sections: readonly PanelSection[];
  readonly activeSection: PanelSectionId;
  readonly onOpen: (view: PanelView) => void;
}

const ICON_PATHS: Record<PanelSectionId, readonly string[]> = {
  today: ['M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z', 'M8 3v4M16 3v4M4 10h16', 'm9 15 2 2 4-4'],
  cash: ['M3 7h18v11H3z', 'M12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', 'M6.5 12.5h.01M17.5 12.5h.01'],
  team: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M2.5 20c.4-3.6 2.900-5.500 6.500-5.500s6.100 1.900 6.500 5.500', 'M16 4.500a3.500 3.500 0 0 1 0 6.300M18.500 15c1.800.8 2.800 2.500 3 5'],
  stock: ['M4 8l8-4 8 4v8l-8 4-8-4z', 'M4 8l8 4 8-4M12 12v8'],
  business: ['M4 10v10h16V10', 'M3 10l1.500-6h15L21 10a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z', 'M10 20v-5h4v5'],
  profile: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.500 20.500c.6-4 3.500-6 7.500-6s6.900 2 7.500 6'],
};

export function PanelNav({ sections, activeSection, onOpen }: PanelNavProps) {
  return (
    <nav
      aria-label="Secciones del panel"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-linea-fuerte bg-panel pb-[env(safe-area-inset-bottom)] lg:sticky lg:top-6 lg:z-0 lg:self-start lg:border-0 lg:bg-transparent lg:pb-0"
    >
      <ul className="mx-auto flex max-w-xl lg:max-w-none lg:flex-col lg:gap-1.5">
        {sections.map((section) => {
          const active = section.id === activeSection;
          return (
            <li key={section.id} className="flex-1">
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onOpen(section.views[0]!.id)}
                className={`flex min-h-[62px] w-full cursor-pointer flex-col items-center justify-center gap-1 px-1 text-xs font-semibold transition-colors lg:min-h-[50px] lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-4 lg:text-base ${
                  active
                    ? 'text-acento-texto lg:bg-acento lg:text-tinta'
                    : 'text-suave hover:text-crema lg:hover:bg-panel'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full lg:h-auto lg:w-auto lg:bg-transparent ${
                    active ? 'bg-acento/18' : ''
                  }`}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[22px] w-[22px]" aria-hidden="true">
                    {ICON_PATHS[section.id].map((d) => <path key={d} d={d} />)}
                  </svg>
                </span>
                {section.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
