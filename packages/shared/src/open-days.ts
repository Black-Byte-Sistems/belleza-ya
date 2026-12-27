const ALL_DAYS: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

const DAY_INDEX: Readonly<Record<string, number>> = {
  domingo: 0, domingos: 0, dom: 0,
  lunes: 1, lun: 1,
  martes: 2, mar: 2,
  miercoles: 3, mie: 3,
  jueves: 4, jue: 4,
  viernes: 5, vie: 5,
  sabado: 6, sabados: 6, sab: 6,
};

/** Weekdays in the order a Colombian business lists them, Monday first. */
export const WEEKDAYS_MONDAY_FIRST: readonly { readonly day: number; readonly name: string }[] = [
  { day: 1, name: 'Lunes' }, { day: 2, name: 'Martes' }, { day: 3, name: 'Miércoles' }, { day: 4, name: 'Jueves' },
  { day: 5, name: 'Viernes' }, { day: 6, name: 'Sábado' }, { day: 0, name: 'Domingo' },
];

const RANGE_WORDS = new Set(['a', 'al', 'hasta', '-']);
const NEUTRAL_WORDS = new Set(['y', 'e', 'de', 'el', 'los', 'festivo', 'festivos']);
const DIACRITICS = /[\u0300-\u036f]/g;

/**
 * Reads the weekdays (0 = domingo) out of the free-text label the owner writes in settings.
 * Returns null when the text is not fully understood, so callers never close a day by guessing.
 */
export function parseOpenDays(label: string): ReadonlySet<number> | null {
  const text = label.normalize('NFD').replace(DIACRITICS, '').toLowerCase().replace(/[–—]/g, '-');
  if (/^\s*todos los dias\s*$/.test(text)) return new Set(ALL_DAYS);

  const tokens = text.match(/[a-z]+|\d+|-/g) ?? [];
  const days = new Set<number>();
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    const start = DAY_INDEX[token];
    if (start === undefined) {
      if (NEUTRAL_WORDS.has(token)) continue;
      return null;
    }
    if (!RANGE_WORDS.has(tokens[i + 1] ?? '')) {
      days.add(start);
      continue;
    }
    const end = DAY_INDEX[tokens[i + 2] ?? ''];
    if (end === undefined) return null;
    // "Lunes a lunes" means the whole week, so the range always walks at least one step.
    days.add(start);
    let day = start;
    do {
      day = (day + 1) % 7;
      days.add(day);
    } while (day !== end);
    i += 2;
  }
  return days.size > 0 ? days : null;
}

/** `dateKey` is a YYYY-MM-DD calendar date in the business timezone. */
export function isOpenOnDate(openDaysLabel: string, dateKey: string): boolean {
  const days = parseOpenDays(openDaysLabel);
  return days === null || days.has(new Date(`${dateKey}T00:00:00Z`).getUTCDay());
}

/** Writes a set of weekdays as a label that `parseOpenDays` reads back without ambiguity. */
export function formatOpenDays(days: ReadonlySet<number>): string {
  const open = WEEKDAYS_MONDAY_FIRST.map((d, index) => ({ ...d, index })).filter((d) => days.has(d.day));
  const first = open[0];
  const last = open[open.length - 1];
  if (!first || !last) return '';
  if (open.length > 2 && last.index - first.index === open.length - 1) {
    return `${first.name} a ${last.name.toLowerCase()}`;
  }
  const names = open.map((d, i) => (i === 0 ? d.name : d.name.toLowerCase()));
  return names.length === 1 ? first.name : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}
