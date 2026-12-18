import { useEffect, useState, type FormEvent } from 'react';
import type {
  CatalogItemDto,
  CreateCatalogItemPayload,
  TenantBrandThemeId,
  TenantPublicSummary,
  UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../../types/index.js';
import { TenantCatalogSection } from './TenantCatalogSection.js';

interface TenantSettingsPanelProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly onUpdateSettings: (patch: UpdateTenantSettingsPayload) => Promise<void>;
  readonly onCreateCatalogItem: (item: CreateCatalogItemPayload) => Promise<void>;
}

export function TenantSettingsPanel({
  preset,
  tenant,
  services,
  products,
  onUpdateSettings,
  onCreateCatalogItem,
}: TenantSettingsPanelProps) {
  const [businessName, setBusinessName] = useState(tenant.businessName);
  const [tagline, setTagline] = useState(tenant.branding.tagline ?? '');
  const [logoUrl, setLogoUrl] = useState(tenant.branding.logoUrl ?? '');
  const [nequiPhone, setNequiPhone] = useState(tenant.nequiQrPhone ?? '');
  const [themeId, setThemeId] = useState<TenantBrandThemeId>(tenant.branding.themeId);
  const [customNoteKey, setCustomNoteKey] = useState('especialidad');
  const [customNoteVal, setCustomNoteVal] = useState(tenant.branding.customFields.especialidad ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setBusinessName(tenant.businessName);
    setTagline(tenant.branding.tagline ?? '');
    setLogoUrl(tenant.branding.logoUrl ?? '');
    setNequiPhone(tenant.nequiQrPhone ?? '');
    setThemeId(tenant.branding.themeId);
    const firstKey = Object.keys(tenant.branding.customFields)[0] ?? 'especialidad';
    setCustomNoteKey(firstKey);
    setCustomNoteVal(tenant.branding.customFields[firstKey] ?? '');
  }, [tenant]);

  const handleSaveBrand = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const nextCustomFields = { ...tenant.branding.customFields };
      if (customNoteKey.trim() && customNoteVal.trim()) {
        nextCustomFields[customNoteKey.trim()] = customNoteVal.trim();
      }
      await onUpdateSettings({
        businessName: businessName.trim(),
        nequiQrPhone: nequiPhone.trim() || null,
        branding: {
          themeId,
          logoUrl: logoUrl.trim() || null,
          tagline: tagline.trim() || null,
          customFields: nextCustomFields,
        },
      });
      setMessage('Configuración y marca guardadas en JSONB.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No pudimos guardar los cambios.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Configuración del negocio">
      <div className="border-b border-linea pb-3">
        <span className="font-etiqueta text-xs tracking-widest text-acento-texto uppercase">
          Personalización multi-tenant · JSONB aislado
        </span>
        <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
          Configurar mi {preset.businessSingular}
        </h2>
      </div>

      <form onSubmit={handleSaveBrand} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1" htmlFor="cfg-business-name">
            <span className="font-etiqueta text-xs text-suave uppercase">Nombre comercial</span>
            <input id="cfg-business-name" name="businessName" type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
          <label className="block space-y-1" htmlFor="cfg-nequi-phone">
            <span className="font-etiqueta text-xs text-suave uppercase">Celular Nequi QR</span>
            <input id="cfg-nequi-phone" name="nequiQrPhone" type="tel" value={nequiPhone} onChange={(e) => setNequiPhone(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
          <label className="block space-y-1" htmlFor="cfg-tagline">
            <span className="font-etiqueta text-xs text-suave uppercase">Frase corta o promesa</span>
            <input id="cfg-tagline" name="tagline" type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Ej. Uñas acrílicas, Soft Gel y diseño" className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
          <label className="block space-y-1" htmlFor="cfg-logo-url">
            <span className="font-etiqueta text-xs text-suave uppercase">URL Logo (opcional https://)</span>
            <input id="cfg-logo-url" name="logoUrl" type="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
        </div>

        <div className="space-y-2">
          <span className="font-etiqueta text-xs text-suave uppercase">Paleta visual del comercio</span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {preset.availableThemes.map((theme) => {
              const selected = themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setThemeId(theme.id)}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    selected ? 'border-acento bg-acento/12 text-crema' : 'border-linea bg-panel-2 text-suave hover:border-linea-fuerte'
                  }`}
                >
                  <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border border-white/30" style={{ backgroundColor: theme.previewSwatchHex }} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-crema">{theme.label}</span>
                    <span className="block text-xs text-suave">{theme.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1" htmlFor="cfg-jsonb-key">
            <span className="font-etiqueta text-xs text-suave uppercase">Campo propio JSONB (clave)</span>
            <input id="cfg-jsonb-key" name="customFieldKey" type="text" value={customNoteKey} onChange={(e) => setCustomNoteKey(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
          <label className="block space-y-1" htmlFor="cfg-jsonb-val">
            <span className="font-etiqueta text-xs text-suave uppercase">Valor visible al cliente</span>
            <input id="cfg-jsonb-val" name="customFieldValue" type="text" value={customNoteVal} onChange={(e) => setCustomNoteVal(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
        </div>

        {message && <p className="font-etiqueta text-xs text-acento-texto" role="status">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-acento px-5 font-display text-xl tracking-wide text-tinta uppercase hover:bg-acento-hover disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar marca y datos'}
        </button>
      </form>

      <TenantCatalogSection
        services={services}
        products={products}
        onCreateCatalogItem={onCreateCatalogItem}
      />
    </section>
  );
}
