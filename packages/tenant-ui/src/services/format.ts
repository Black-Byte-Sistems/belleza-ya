const COP_FORMAT = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

export function formatCop(cents: number): string {
  const pesos = Math.round(cents / 100);
  const sign = pesos < 0 ? '-' : '';
  return `${sign}$${COP_FORMAT.format(Math.abs(pesos))}`;
}

export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 10);
}

export function formatPhoneDisplay(raw: string): string {
  const digits = normalizePhone(raw);
  if (digits.length !== 10) return raw;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  return toLocalDateKey(new Date());
}

export interface DayOption {
  readonly dateKey: string;
  readonly shortLabel: string;
  readonly fullLabel: string;
}

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function getNextDays(count = 7): readonly DayOption[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const items: DayOption[] = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const dateKey = toLocalDateKey(d);
    const weekday = WEEKDAYS[d.getDay()] ?? '';
    const month = MONTHS[d.getMonth()] ?? '';
    const dayNum = d.getDate();
    const shortLabel = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : weekday;
    const fullLabel = `${dayNum} ${month}`;
    items.push({ dateKey, shortLabel, fullLabel });
  }
  return items;
}

export function toLocalIso(dateKey: string, timeHHMM: string): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const [hStr, minStr] = timeHHMM.split(':');
  const d = new Date(
    Number(yStr ?? 2026),
    Number(mStr ?? 1) - 1,
    Number(dStr ?? 1),
    Number(hStr ?? 9),
    Number(minStr ?? 0),
    0,
    0,
  );
  return d.toISOString();
}

export function formatTimeFromIso(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

/** Reads whole pesos from free text such as "$ 45.000". */
export function parseCopInput(text: string): number {
  return Number(text.replace(/\D/g, '') || 0);
}

export function addMinutesIso(startIso: string, minutes: number): string {
  const ms = new Date(startIso).getTime() + minutes * 60_000;
  return new Date(ms).toISOString();
}

/** Short code a client can read aloud; the full id stays internal. */
export function formatBookingCode(appointmentId: string): string {
  return appointmentId.replace(/-/g, '').slice(-6).toUpperCase();
}

export function getBusinessMonogram(name: string): string {
  const words = name
    .replace(/&/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !['la', 'el', 'de', 'y', 'the'].includes(w.toLowerCase()));
  if (words.length >= 2) {
    return `${words[0]!.charAt(0)}${words[1]!.charAt(0)}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'BY';
}

export function buildWhatsappUrl(rawPhone: string | null | undefined, message: string): string | null {
  const digits = (rawPhone ?? '').replace(/\D/g, '');
  if (digits.length < 7) return null;
  const intl = digits.length === 10 ? `57${digits}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export function isAfternoonIso(startIso: string): boolean {
  return new Date(startIso).getHours() >= 12;
}

export function resolveMapsLink(mapsUrl?: string | null, address?: string | null): string | null {
  const cleanUrl = mapsUrl?.trim();
  if (cleanUrl) return cleanUrl;
  const cleanAddress = address?.trim();
  if (!cleanAddress) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddress)}`;
}

export function computeDepositPreview(
  priceCents: number,
  depositPercent: number,
  paymentMethod: string,
): { readonly depositCents: number; readonly balanceDueCents: number } {
  if (paymentMethod === 'cash' || depositPercent <= 0 || priceCents <= 0) {
    return { depositCents: 0, balanceDueCents: Math.max(0, priceCents) };
  }
  const depositCents = depositPercent >= 100 ? priceCents : Math.round((priceCents * depositPercent) / 100);
  return { depositCents, balanceDueCents: Math.max(0, priceCents - depositCents) };
}
