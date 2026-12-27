import { useEffect, useState, type FormEvent } from 'react';
import {
  formatOpenDays,
  parseOpenDays,
  WEEKDAYS_MONDAY_FIRST,
  type TenantBrandThemeId,
  type TenantPublicSummary,
  type UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../../types/index.js';
import { BTN_PRIMARY, PANEL_CARD, PANEL_FIELD } from './panel-ui.js';
import { PanelFieldLabel, PanelHeading } from './PanelHeading.js';
import { TenantAutomationFields } from './TenantAutomationFields.js';
import { TenantHoursFields } from './TenantHoursFields.js';
import { TenantThemePicker } from './TenantThemePicker.js';

interface TenantSettingsPanelProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly onUpdateSettings: (patch: UpdateTenantSettingsPayload) => Promise<void>;
}

function readHours(tenant: TenantPublicSummary) {
  const [openTime = '09:00', closeTime = '19:00'] = tenant.hoursLabel.split(' - ');
  const openDays = parseOpenDays(tenant.openDaysLabel) ?? new Set(WEEKDAYS_MONDAY_FIRST.map((d) => d.day));
  return { openDays, openTime, closeTime };
}

export function TenantSettingsPanel({
  preset,
  tenant,
  onUpdateSettings,
}: TenantSettingsPanelProps) {
  const [businessName, setBusinessName] = useState(tenant.businessName);
  const [tagline, setTagline] = useState(tenant.branding.tagline ?? '');
  const [logoUrl, setLogoUrl] = useState(tenant.branding.logoUrl ?? '');
  const [address, setAddress] = useState(tenant.branding.customFields.direccion ?? '');
  const [nequiPhone, setNequiPhone] = useState(tenant.nequiQrPhone ?? '');
  const [whatsapp, setWhatsapp] = useState(tenant.whatsappPhone ?? '');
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
    setWhatsapp(tenant.whatsappPhone ?? '');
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
        whatsappPhone: whatsapp.trim() || null,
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
    <section className="space-y-4" aria-label="Datos, horario y colores">
      <PanelHeading title="Datos, horario y colores" hint="Cambia lo que necesites y toca Guardar." />

      <form onSubmit={handleSaveBrand} className="space-y-4">
        <div className={`${PANEL_CARD} grid grid-cols-1 gap-3.5 sm:grid-cols-2`}>
          <h3 className="text-lg font-semibold text-crema sm:col-span-2">Datos de tu {preset.businessSingular}</h3>
          <PanelFieldLabel label="Nombre">
            <input name="businessName" type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Frase corta">
            <input name="tagline" type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Ej. Cortes clásicos y barba" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Dirección" className="sm:col-span-2">
            <input name="address" type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ej. Calle 70 #5-21, Local 3, Bogotá" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="WhatsApp donde te escriben tus clientes">
            <input name="whatsappPhone" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Déjalo vacío si no quieres mostrarlo" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Celular de Nequi para recibir pagos">
            <input name="nequiQrPhone" type="tel" value={nequiPhone} onChange={(e) => setNequiPhone(e.target.value)} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Enlace de tu logo (opcional)">
            <input name="logoUrl" type="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Otro dato para tus clientes (título)">
            <input name="customFieldKey" type="text" value={customNoteKey} onChange={(e) => setCustomNoteKey(e.target.value)} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Qué dice ese dato">
            <input name="customFieldValue" type="text" value={customNoteVal} onChange={(e) => setCustomNoteVal(e.target.value)} className={PANEL_FIELD} />
          </PanelFieldLabel>
        </div>

        <TenantHoursFields
          openDays={hours.openDays} onOpenDaysChange={(openDays) => setHours((h) => ({ ...h, openDays }))}
          openTime={hours.openTime} onOpenTimeChange={(openTime) => setHours((h) => ({ ...h, openTime }))}
          closeTime={hours.closeTime} onCloseTimeChange={(closeTime) => setHours((h) => ({ ...h, closeTime }))}
        />

        <TenantAutomationFields
          mapsUrl={mapsUrl} onMapsUrlChange={setMapsUrl}
          depositPercent={depositPercent} onDepositPercentChange={setDepositPercent}
          reactivationDays={reactivationDays} onReactivationDaysChange={setReactivationDays}
          remindersEnabled={remindersEnabled} onRemindersChange={setRemindersEnabled}
          reviewsEnabled={reviewsEnabled} onReviewsChange={setReviewsEnabled}
        />

        <TenantThemePicker themes={preset.availableThemes} selectedThemeId={themeId} onSelect={setThemeId} />

        <div className="sticky bottom-[calc(62px+env(safe-area-inset-bottom))] z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-linea-fuerte bg-panel px-4 py-3 sm:mx-0 sm:rounded-2xl sm:border lg:bottom-4">
          <button type="submit" disabled={saving} className={BTN_PRIMARY}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
          {message && <p className="text-sm font-semibold text-crema" role="status">{message}</p>}
        </div>
      </form>
    </section>
  );
}
