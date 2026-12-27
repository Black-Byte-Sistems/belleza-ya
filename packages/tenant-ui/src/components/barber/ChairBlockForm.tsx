import { useState, type FormEvent } from 'react';
import { canManageShop, ScheduleBlockReason, type AuthSessionUser, type BarberRosterDto, type StaffBlockDto } from '@belleza-ya/shared';
import { usePanelForm } from '../../hooks/usePanelForm.js';
import { formatTimeFromIso, getTodayDateKey } from '../../services/format.js';
import type { ChairBlockInput, VerticalCopyPreset } from '../../types/index.js';
import { BTN_PRIMARY, BTN_SECONDARY, choiceClass, PANEL_FIELD, PANEL_ITEM } from './panel-ui.js';
import { PanelFormShell } from './PanelFormShell.js';
import { PanelFieldLabel, PanelHeading } from './PanelHeading.js';

interface ChairBlockFormProps {
  readonly preset: VerticalCopyPreset;
  readonly user: AuthSessionUser;
  readonly roster: readonly BarberRosterDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly onCreateBlock: (input: ChairBlockInput) => Promise<void>;
  readonly onDeleteBlock: (blockId: string) => Promise<void>;
}

const REASONS: { value: ScheduleBlockReason; label: string }[] = [
  { value: ScheduleBlockReason.WALK_IN, label: 'Cliente sin cita' },
  { value: ScheduleBlockReason.LUNCH, label: 'Almuerzo' },
  { value: ScheduleBlockReason.PERSONAL, label: 'Asunto personal' },
];
const DURATIONS = [
  { minutes: 30, label: 'Media hora' },
  { minutes: 60, label: '1 hora' },
  { minutes: 90, label: 'Hora y media' },
  { minutes: 120, label: '2 horas' },
];

export function ChairBlockForm({ preset, user, roster, blocks, onCreateBlock, onDeleteBlock }: ChairBlockFormProps) {
  const seesShop = canManageShop(user.role);
  const form = usePanelForm();
  const selectableStaff = roster.filter((b) => b.canAcceptAppointments);
  const [staffId, setStaffId] = useState(seesShop ? (selectableStaff[0]?.id ?? user.id) : user.id);
  const [startTime, setStartTime] = useState('12:30');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [reason, setReason] = useState<ScheduleBlockReason>(ScheduleBlockReason.WALK_IN);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveStaffId = seesShop
    ? selectableStaff.some((b) => b.id === staffId) ? staffId : (selectableStaff[0]?.id ?? user.id)
    : user.id;

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onCreateBlock({
        tenantId: user.tenantId,
        staffId: effectiveStaffId,
        workDate: getTodayDateKey(),
        startTime,
        durationMinutes,
        reason,
        notes: notes.trim() || REASONS.find((r) => r.value === reason)?.label || 'Bloqueo',
      });
      setNotes('');
      form.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos bloquear esa hora.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4" aria-label="Horas bloqueadas">
      <PanelHeading
        title="Horas bloqueadas"
        hint="Aparta un rato de hoy para que nadie lo reserve."
        action={!form.isOpen && <button type="button" onClick={() => form.open()} className={BTN_PRIMARY}>Bloquear una hora</button>}
      />

      {form.isOpen && (
        <PanelFormShell formRef={form.formRef} title="Bloquear una hora de hoy" saving={saving} error={error} submitLabel="Bloquear" onSubmit={handleSubmit} onCancel={form.close}>
          <div role="group" aria-label="Motivo" className="flex flex-wrap gap-2 sm:col-span-2">
            {REASONS.map((r) => (
              <button key={r.value} type="button" aria-pressed={reason === r.value} onClick={() => setReason(r.value)} className={choiceClass(reason === r.value)}>
                {r.label}
              </button>
            ))}
          </div>
          {seesShop && (
            <PanelFieldLabel label={preset.specialistSingular} className="sm:col-span-2">
              <select value={effectiveStaffId} onChange={(e) => setStaffId(e.target.value)} className={PANEL_FIELD}>
                {selectableStaff.map((b) => <option key={b.id} value={b.id}>{b.fullName}</option>)}
              </select>
            </PanelFieldLabel>
          )}
          <PanelFieldLabel label="Desde">
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Durante">
            <select value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className={PANEL_FIELD}>
              {DURATIONS.map((d) => <option key={d.minutes} value={d.minutes}>{d.label}</option>)}
            </select>
          </PanelFieldLabel>
          <PanelFieldLabel label="Nota (opcional)" className="sm:col-span-2">
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={PANEL_FIELD} />
          </PanelFieldLabel>
        </PanelFormShell>
      )}

      {blocks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea-fuerte p-6 text-center text-sm text-suave">No hay horas bloqueadas.</p>
      ) : (
        <ul className="grid gap-2.5 md:grid-cols-2">
          {blocks.map((blk) => (
            <li key={blk.id} className={`${PANEL_ITEM} flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <p className="font-semibold text-crema tabular-nums">
                  {formatTimeFromIso(blk.startIso)} a {formatTimeFromIso(blk.endIso)}
                </p>
                <p className="text-sm break-words text-suave">
                  {seesShop ? `${roster.find((b) => b.id === blk.staffId)?.fullName ?? preset.specialistSingular} · ` : ''}
                  {blk.notes}
                </p>
              </div>
              <button type="button" onClick={() => void onDeleteBlock(blk.id)} className={`${BTN_SECONDARY} shrink-0`}>Liberar</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
