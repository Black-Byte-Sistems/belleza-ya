import { useEffect, useId, useMemo, useRef, useState } from 'react';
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
  const specialtyId = useId();
  const urlId = useId();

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
      setFeedback('Foto optimizada lista para guardar en tu perfil.');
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
      setFeedback(`Perfil de ${target.fullName} guardado y visible al instante para tus clientes.`);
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
    <section aria-label="Estudio de retrato profesional e IA" className="space-y-5 rounded-2xl border border-linea bg-panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-linea pb-4">
        <div>
          <p className="font-etiqueta text-xs tracking-widest text-acento-texto uppercase">Presencia profesional</p>
          <h2 className="mt-1 font-display text-2xl text-crema uppercase">Retrato del equipo + Prompt de IA</h2>
          <p className="mt-1 max-w-2xl text-sm text-suave">
            Un retrato nítido aumenta la confianza al instante. Toma una selfie simple, copia el prompt adaptado a tu negocio y sube aquí tu foto 3:4.
          </p>
        </div>
        {isOwner && editableMembers.length > 1 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Seleccionar integrante del equipo">
            {editableMembers.map((member) => (
              <button
                key={member.id}
                type="button"
                aria-pressed={member.id === target?.id}
                onClick={() => setSelectedId(member.id)}
                className={`min-h-[40px] cursor-pointer rounded-xl border px-3 font-etiqueta text-xs uppercase transition-colors ${
                  member.id === target?.id
                    ? 'border-acento bg-acento font-bold text-tinta'
                    : 'border-linea bg-panel-2 text-crema hover:border-linea-fuerte'
                }`}
              >
                {member.fullName}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-linea bg-panel-2 p-4 lg:col-span-5">
          <div className="relative mx-auto aspect-[3/4] max-w-[230px] overflow-hidden rounded-2xl border border-linea-fuerte bg-panel">
            {avatarUrl ? (
              <img src={resolvePublicAssetUrl(avatarUrl)} alt={`Vista previa de ${target?.fullName ?? user.fullName}`} className="h-full w-full object-cover object-top" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
                <span className="font-display text-5xl text-crema/45">{getBusinessMonogram(target?.fullName ?? user.fullName)}</span>
                <span className="text-xs text-suave">Sin retrato aún — sube el tuyo abajo</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void handleFileChange(e.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-linea-fuerte bg-panel px-3 font-etiqueta text-xs text-crema uppercase transition-colors hover:border-acento">
              Subir foto (JPG/PNG)
            </button>
            {avatarUrl && (
              <button type="button" onClick={() => setAvatarUrl('')} className="min-h-[44px] cursor-pointer rounded-xl border border-linea px-3 font-etiqueta text-xs text-suave uppercase hover:text-crema">
                Quitar
              </button>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor={specialtyId} className="block font-etiqueta text-xs text-suave uppercase">Especialidad visible</label>
            <input id={specialtyId} value={specialty} maxLength={80} onChange={(e) => setSpecialty(e.target.value)} placeholder="Ej. Maestro fade & navaja" className="min-h-[44px] w-full rounded-xl border border-linea bg-panel px-3 text-sm text-crema" />
          </div>
          <div className="space-y-1">
            <label htmlFor={urlId} className="block font-etiqueta text-xs text-suave uppercase">O pega enlace de retrato (opcional)</label>
            <input id={urlId} value={avatarUrl.startsWith('data:') ? '' : avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder={avatarUrl.startsWith('data:') ? 'Imagen cargada desde tu dispositivo' : 'https://... o /media/staff/...'} className="min-h-[44px] w-full rounded-xl border border-linea bg-panel px-3 text-xs text-crema" />
          </div>
          {error && <p role="alert" className="rounded-xl border border-neon-rojo/40 bg-neon-rojo/10 px-3 py-2 text-xs text-crema">{error}</p>}
          {feedback && <p role="status" className="rounded-xl border border-acento/40 bg-acento/10 px-3 py-2 text-xs text-crema">{feedback}</p>}
          <button type="submit" disabled={saving || !target} className="min-h-[48px] w-full cursor-pointer rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase transition-colors hover:bg-acento-hover disabled:opacity-60">
            {saving ? 'Guardando retrato...' : 'Guardar foto y especialidad'}
          </button>
        </form>

        <StaffAiPromptGuideCard styleVariant={styleVariant} variantLabels={variantLabels} promptText={promptText} copied={copied} onSelectVariant={setStyleVariant} onCopyPrompt={() => void handleCopyPrompt()} />
      </div>
    </section>
  );
}
