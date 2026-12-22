import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BusinessVertical,
  UserRole,
  type AuthSessionUser,
  type BarberRosterDto,
  type TenantPublicSummary,
  type UpdateStaffProfilePayload,
} from '@belleza-ya/shared';
import { resolvePublicAssetUrl } from '../../services/asset-url.js';
import { getBusinessMonogram } from '../../services/format.js';
import {
  buildStaffPortraitPrompt,
  compressPortraitFileToDataUrl,
  type PromptStyleVariant,
} from '../../services/staff-ai-prompt.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY, choiceClass, PANEL_CARD, PANEL_FIELD } from './panel-ui.js';
import { PanelFieldLabel, PanelHeading } from './PanelHeading.js';
import { StaffAiPromptGuideCard } from './StaffAiPromptGuideCard.js';

interface StaffPhotoPromptStudioProps {
  readonly preset: VerticalCopyPreset;
  readonly user: AuthSessionUser;
  readonly tenant: TenantPublicSummary;
  readonly roster: readonly BarberRosterDto[];
  readonly onSaveProfile: (payload: UpdateStaffProfilePayload) => Promise<BarberRosterDto>;
}

export function StaffPhotoPromptStudio({
  preset,
  user,
  tenant,
  roster,
  onSaveProfile,
}: StaffPhotoPromptStudioProps) {
  const isOwner = user.role === UserRole.OWNER;
  const editableMembers = useMemo(
    () => (isOwner ? roster : roster.filter((r) => r.id === user.id)),
    [isOwner, roster, user.id],
  );
  const [selectedId, setSelectedId] = useState<string>(() => editableMembers[0]?.id ?? user.id);
  const target = editableMembers.find((m) => m.id === selectedId) ?? editableMembers[0];

  const [specialty, setSpecialty] = useState(target?.specialty ?? '');
  const [avatarUrl, setAvatarUrl] = useState(target?.avatarUrl ?? '');
  const [styleVariant, setStyleVariant] = useState<PromptStyleVariant>('primary');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSpecialty(target?.specialty ?? '');
    setAvatarUrl(target?.avatarUrl ?? '');
    setFeedback(null);
    setError(null);
  }, [target?.id, target?.specialty, target?.avatarUrl]);

  const promptText = useMemo(
    () =>
      buildStaffPortraitPrompt({
        vertical: preset.vertical,
        businessName: tenant.businessName,
        fullName: target?.fullName ?? user.fullName,
        specialty: specialty.trim() || target?.specialty,
        styleVariant,
      }),
    [preset.vertical, tenant.businessName, target?.fullName, target?.specialty, user.fullName, specialty, styleVariant],
  );

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setFeedback(null);
    try {
      setAvatarUrl(await compressPortraitFileToDataUrl(file));
      setFeedback('Foto lista. Toca Guardar para publicarla.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible procesar la foto');
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Copia manualmente el texto del recuadro.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await onSaveProfile({
        staffId: target.id,
        specialty: specialty.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
      });
      setFeedback(`Perfil de ${target.fullName} guardado. Tus clientes ya lo ven.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el retrato');
    } finally {
      setSaving(false);
    }
  };

  const variantLabels: readonly [string, string] =
    preset.vertical === BusinessVertical.BARBER
      ? ['Urbano oscuro · Delantal', 'Editorial minimalista']
      : ['Atelier crema & oro', 'Luminoso neutro'];

  return (
    <section aria-label="Fotos del equipo" className="space-y-4">
      <PanelHeading
        title={isOwner ? 'Fotos del equipo' : 'Mi foto'}
        hint="Es lo primero que ve el cliente al elegir con quién reservar."
      />
      {isOwner && editableMembers.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="De quién es la foto">
          {editableMembers.map((member) => (
            <button key={member.id} type="button" aria-pressed={member.id === target?.id} onClick={() => setSelectedId(member.id)} className={choiceClass(member.id === target?.id)}>
              {member.fullName.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <form onSubmit={handleSave} className={`${PANEL_CARD} space-y-4`}>
          <div className="relative mx-auto aspect-[3/4] max-w-[230px] overflow-hidden rounded-2xl border border-linea-fuerte bg-panel">
            {avatarUrl ? (
              <img src={resolvePublicAssetUrl(avatarUrl)} alt={`Vista previa de ${target?.fullName ?? user.fullName}`} className="h-full w-full object-cover object-top" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
                <span className="font-display text-5xl text-crema/45">{getBusinessMonogram(target?.fullName ?? user.fullName)}</span>
                <span className="text-sm text-suave">Todavía sin foto</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void handleFileChange(e.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} className={`${BTN_SECONDARY} flex-1`}>
              {avatarUrl ? 'Cambiar foto' : 'Subir foto'}
            </button>
            {avatarUrl && (
              <button type="button" onClick={() => setAvatarUrl('')} className={BTN_QUIET}>
                Quitar
              </button>
            )}
          </div>
          <PanelFieldLabel label="Especialidad">
            <input value={specialty} maxLength={80} onChange={(e) => setSpecialty(e.target.value)} placeholder="Ej. Degradados y navaja" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="O pega el enlace de una foto (opcional)">
            <input value={avatarUrl.startsWith('data:') ? '' : avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder={avatarUrl.startsWith('data:') ? 'Ya elegiste una foto de tu equipo' : 'https://...'} className={PANEL_FIELD} />
          </PanelFieldLabel>
          {error && <p role="alert" className="rounded-xl border border-neon-rojo/40 bg-neon-rojo/10 px-3 py-2 text-sm text-crema">{error}</p>}
          {feedback && <p role="status" className="rounded-xl border border-acento/40 bg-acento/10 px-3 py-2 text-sm text-crema">{feedback}</p>}
          <button type="submit" disabled={saving || !target} className={`${BTN_PRIMARY} w-full`}>
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </form>

        <StaffAiPromptGuideCard styleVariant={styleVariant} variantLabels={variantLabels} promptText={promptText} copied={copied} onSelectVariant={setStyleVariant} onCopyPrompt={() => void handleCopyPrompt()} />
      </div>
    </section>
  );
}
