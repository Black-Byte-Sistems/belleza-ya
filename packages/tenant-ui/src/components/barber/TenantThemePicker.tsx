import type { TenantBrandThemeId } from '@belleza-ya/shared';
import type { VerticalBrandThemePreset } from '../../types/index.js';
import { PANEL_CARD } from './panel-ui.js';

interface TenantThemePickerProps {
  readonly themes: readonly VerticalBrandThemePreset[];
  readonly selectedThemeId: TenantBrandThemeId;
  readonly onSelect: (id: TenantBrandThemeId) => void;
}

export function TenantThemePicker({ themes, selectedThemeId, onSelect }: TenantThemePickerProps) {
  return (
    <div className={`${PANEL_CARD} space-y-3.5`}>
      <h3 className="text-lg font-semibold text-crema">Colores</h3>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {themes.map((theme) => {
          const selected = selectedThemeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(theme.id)}
              className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                selected ? 'border-acento bg-acento/12 text-crema' : 'border-linea bg-panel-2 text-suave hover:border-linea-fuerte'
              }`}
            >
              <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border border-white/30" style={{ backgroundColor: theme.previewSwatchHex }} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-crema">{theme.label}</span>
                <span className="block text-sm text-suave">{theme.description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
