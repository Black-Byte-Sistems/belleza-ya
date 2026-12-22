import { useEffect, useState, type FormEvent } from 'react';
import {
  formatOpenDays,
  parseOpenDays,
  WEEKDAYS_MONDAY_FIRST,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
  type TenantBrandThemeId,
  type TenantPublicSummary,
  type UpdateCatalogItemPayload,
  type UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../../types/index.js';
import { TenantAutomationFields } from './TenantAutomationFields.js';
import { TenantCatalogSection } from './TenantCatalogSection.js';
import { TenantHoursFields } from './TenantHoursFields.js';
import { TenantShareLinkCard } from './TenantShareLinkCard.js';
import { TenantThemePicker } from './TenantThemePicker.js';

interface TenantSettingsPanelProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly onUpdateSettings: (patch: UpdateTenantSettingsPayload) => Promise<void>;
  readonly onCreateCatalogItem: (item: CreateCatalogItemPayload) => Promise<void>;
  readonly onUpdateCatalogItem: (itemId: string, patch: UpdateCatalogItemPayload) => Promise<void>;
  readonly onDeleteCatalogItem: (itemId: string) => Promise<void>;
}

function readHours(tenant: TenantPublicSummary) {
  const [openTime = '09:00', closeTime = '19:00'] = tenant.hoursLabel.split(' - ');
  const openDays = parseOpenDays(tenant.openDaysLabel) ?? new Set(WEEKDAYS_MONDAY_FIRST.map((d) => d.day));
  return { openDays, openTime, closeTime };
}

export function TenantSettingsPanel({
  preset,
  tenant,
  services,
  products,
  onUpdateSettings,
  onCreateCatalogItem,
  onUpdateCatalogItem,
  onDeleteCatalogItem,
}: TenantSettingsPanelProps) {
  const [businessName, setBusinessName] = useState(tenant.businessName);
  const [tagline, setTagline] = useState(tenant.branding.tagline ?? '');
  const [logoUrl, setLogoUrl] = useState(tenant.branding.logoUrl ?? '');
  const [address, setAddress] = useState(tenant.branding.customFields.direccion ?? '');
  const [nequiPhone, setNequiPhone] = useState(tenant.nequiQrPhone ?? '');
  const [themeId, setThemeId] = useState<TenantBrandThemeId>(tenant.branding.themeId);
  const [hours, setHours] = useState(() => readHours(tenant));
  const [mapsUrl, setMapsUrl] = useState(tenant.mapsUrl ?? '');
  const [depositPercent, setDepositPercent] = useState(tenant.depositPercent);
  const [reactivationDays, setReactivationDays] = useState(tenant.reactivationDays);
  const [remindersEnabled, setRemindersEnabled] = useState(tenant.remindersEnabled);
  const [reviewsEnabled, setReviewsEnabled] = useState(tenant.reviewsEnabled);
  const [customNoteKey, setCustomNoteKey] = useState('especialidad');
  const [customNoteVal, setCustomNoteVal] = useState(tenant.branding.customFields.especialidad ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setBusinessName(tenant.businessName);
    setTagline(tenant.branding.tagline ?? '');
    setLogoUrl(tenant.branding.logoUrl ?? '');
    setAddress(tenant.branding.customFields.direccion ?? '');
    setNequiPhone(tenant.nequiQrPhone ?? '');
    setThemeId(tenant.branding.themeId);
    setHours(readHours(tenant));
    setMapsUrl(tenant.mapsUrl ?? '');
    setDepositPercent(tenant.depositPercent);
    setReactivationDays(tenant.reactivationDays);
    setRemindersEnabled(tenant.remindersEnabled);
    setReviewsEnabled(tenant.reviewsEnabled);
    const firstKey = Object.keys(tenant.branding.customFields).find((k) => k !== 'direccion') ?? 'especialidad';
    setCustomNoteKey(firstKey);
    setCustomNoteVal(tenant.branding.customFields[firstKey] ?? '');
  }, [tenant]);

  const handleSaveBrand = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    if (hours.openDays.size === 0) return setMessage('Marca al menos un día de atención.');
    if (hours.closeTime <= hours.openTime) return setMessage('La hora de cierre debe ser posterior a la de apertura.');
    setMessage(null);
    setSaving(true);
    try {
      const nextCustomFields = { ...tenant.branding.customFields };
      if (address.trim()) {
        nextCustomFields.direccion = address.trim();
      } else {
        delete nextCustomFields.direccion;
      }
      if (customNoteKey.trim() && customNoteVal.trim()) {
        nextCustomFields[customNoteKey.trim()] = customNoteVal.trim();
      }
      await onUpdateSettings({
        businessName: businessName.trim(),
        openDaysLabel: formatOpenDays(hours.openDays),
        defaultOpenTime: hours.openTime,
        defaultCloseTime: hours.closeTime,
        nequiQrPhone: nequiPhone.trim() || null,
        mapsUrl: mapsUrl.trim() || null,
        depositPercent,
        reactivationDays,
        remindersEnabled,
        reviewsEnabled,
        branding: {
          themeId,
          logoUrl: logoUrl.trim() || null,
          tagline: tagline.trim() || null,
          customFields: nextCustomFields,
        },
      });
      setMessage('Cambios guardados.');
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
          Tu negocio · Solo tú lo editas
        </span>
        <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">
          Configurar mi {preset.businessSingular}
        </h2>
      </div>

      <TenantShareLinkCard tenant={tenant} />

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
          <label className="block space-y-1 sm:col-span-2" htmlFor="cfg-address">
            <span className="font-etiqueta text-xs text-suave uppercase">Dirección visible en el ticket de reserva</span>
            <input id="cfg-address" name="address" type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ej. Calle 70 #5-21, Local 3 · Bogotá" className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3 text-sm text-crema" />
          </label>
        </div>

        <TenantHoursFields
          openDays={hours.openDays} onOpenDaysChange={(openDays) => setHours((h) => ({ ...h, openDays }))}
          openTime={hours.openTime} onOpenTimeChange={(openTime) => setHours((h) => ({ ...h, openTime }))}
          closeTime={hours.closeTime} onCloseTimeChange={(closeTime) => setHours((h) => ({ ...h, closeTime }))}
        />

        <TenantThemePicker themes={preset.availableThemes} selectedThemeId={themeId} onSelect={setThemeId} />

        <TenantAutomationFields
          mapsUrl={mapsUrl} onMapsUrlChange={setMapsUrl}
          depositPercent={depositPercent} onDepositPercentChange={setDepositPercent}
          reactivationDays={reactivationDays} onReactivationDaysChange={setReactivationDays}
          remindersEnabled={remindersEnabled} onRemindersChange={setRemindersEnabled}
          reviewsEnabled={reviewsEnabled} onReviewsChange={setReviewsEnabled}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1" htmlFor="cfg-jsonb-key">
            <span className="font-etiqueta text-xs text-suave uppercase">Dato propio (nombre)</span>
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
        onUpdateCatalogItem={onUpdateCatalogItem}
        onDeleteCatalogItem={onDeleteCatalogItem}
      />
    </section>
  );
}
