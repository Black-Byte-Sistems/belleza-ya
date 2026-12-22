import { useEffect, useRef } from 'react';

export interface PanelTabItem<T extends string> {
  readonly id: T;
  readonly label: string;
}

interface PanelTabBarProps<T extends string> {
  readonly tabs: readonly PanelTabItem<T>[];
  readonly activeTab: T;
  readonly onSelect: (tab: T) => void;
}

export function PanelTabBar<T extends string>({
  tabs,
  activeTab,
  onSelect,
}: PanelTabBarProps<T>) {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!nav || !active) return;
    nav.scrollTo({ left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2 });
  }, [activeTab]);

  return (
    <nav ref={navRef} aria-label="Secciones del panel" className="relative -mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={activeTab === tab.id}
          onClick={() => onSelect(tab.id)}
          className={`min-h-[44px] shrink-0 cursor-pointer rounded-xl border px-4 font-etiqueta text-xs uppercase transition-colors ${
            activeTab === tab.id
              ? 'border-acento bg-acento font-bold text-tinta'
              : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
