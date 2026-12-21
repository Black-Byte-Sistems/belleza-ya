import { formatTimeFromIso } from '../services/format.js';
import type { BookingStep } from '../types/index.js';
import type { EsteticaStepCrumb } from './EsteticaStepHeader.js';

export function formatEditorialTime(iso: string): string {
  return formatTimeFromIso(iso).replace('am', 'A. M.').replace('pm', 'P. M.');
}

export function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function getShortSpecialistName(fullName: string, allNames: readonly string[]): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] ?? fullName;
  const hasDuplicate = allNames.filter((n) => n.trim().split(/\s+/)[0] === first).length > 1;
  return hasDuplicate && parts[1] ? `${first} ${parts[1].charAt(0)}.` : first;
}

export function getEsteticaStepMeta(step: BookingStep, specialistLabel: string): { readonly title: string; readonly subtitle: string } {
  const map: Record<BookingStep, { readonly title: string; readonly subtitle: string }> = {
    1: { title: `Elige tu ${specialistLabel.toLowerCase()}`, subtitle: 'Artistas disponibles para atenderte hoy.' },
    2: { title: 'Elige tu tratamiento', subtitle: 'Duración real y valor claro desde el primer clic.' },
    3: { title: 'Elige fecha y hora', subtitle: 'Horarios verificados en tiempo real sin cruces.' },
    4: { title: 'Tu invitación de cita', subtitle: 'Confirma tus datos sin crear contraseñas.' },
  };
  return map[step];
}

export function buildEsteticaCrumbs(
  step: BookingStep,
  specialistLabel: string,
  specialistName: string | undefined,
  serviceName: string | undefined,
  slotDayShort: string | undefined,
  slotLabel: string | undefined,
): EsteticaStepCrumb[] {
  return [
    ...(step > 1 && specialistName ? [{ step: 1 as const, label: specialistLabel, value: getFirstName(specialistName) }] : []),
    ...(step > 2 && serviceName ? [{ step: 2 as const, label: 'Tratamiento', value: serviceName }] : []),
    ...(step > 3 && slotLabel ? [{ step: 3 as const, label: 'Horario', value: `${slotDayShort ?? ''} ${slotLabel}`.trim() }] : []),
  ];
}
