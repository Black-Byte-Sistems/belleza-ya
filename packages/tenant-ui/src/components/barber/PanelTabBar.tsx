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
  return (
    <nav aria-label="Secciones del panel" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={activeTab === tab.id}
          onClick={() => onSelect(tab.id)}
          className={`min-h-[44px] cursor-pointer rounded-xl border px-4 font-etiqueta text-xs uppercase transition-colors ${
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
