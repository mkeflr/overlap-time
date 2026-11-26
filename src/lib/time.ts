// Time-zone helpers built on the platform Intl API (IANA zones, DST-aware).

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export interface ZoneParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  weekday: number; // 0 = Sunday
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();
const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let f = partsFormatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      weekday: 'short',
    });
    partsFormatters.set(timeZone, f);
  }
  return f;
}

/** Wall-clock components of `instant` in `timeZone`. */
export function zoneParts(instant: number, timeZone: string): ZoneParts {
  const out: Record<string, string> = {};
  for (const p of partsFormatter(timeZone).formatToParts(instant)) out[p.type] = p.value;
  return {
    year: +out.year,
    month: +out.month,
    day: +out.day,
    hour: +out.hour % 24,
    minute: +out.minute,
    weekday: WEEKDAYS[out.weekday] ?? 0,
  };
}

/** UTC offset of `timeZone` at `instant`, in minutes (e.g. Canberra in summer = +660). */
export function offsetMinutes(instant: number, timeZone: string): number {
  const p = zoneParts(instant, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  const truncated = Math.floor(instant / MINUTE) * MINUTE;
  return Math.round((asUtc - truncated) / MINUTE);
}

/** Calendar-day difference of `timeZone` relative to `homeZone` at `instant` (-1, 0, +1). */
export function dayDiff(instant: number, timeZone: string, homeZone: string): number {
  const a = zoneParts(instant, timeZone);
  const b = zoneParts(instant, homeZone);
  return Math.round((Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) / DAY);
}

export function dayLabel(diff: number): string {
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return diff > 0 ? `+${diff} days` : `${diff} days`;
}

/** Minutes since local midnight in `timeZone`. */
export function minuteOfDay(instant: number, timeZone: string): number {
  const p = zoneParts(instant, timeZone);
  return p.hour * 60 + p.minute;
}

/** The instant at which `timeZone`'s wall clock reads 00:00 on the same local date as `instant`. */
export function startOfLocalDay(instant: number, timeZone: string): number {
  const p = zoneParts(instant, timeZone);
  const wallMidnight = Date.UTC(p.year, p.month - 1, p.day);
  let guess = wallMidnight - offsetMinutes(instant, timeZone) * MINUTE;
  // Refine twice in case the offset differs at midnight (DST day).
  for (let i = 0; i < 2; i++) guess = wallMidnight - offsetMinutes(guess, timeZone) * MINUTE;
  return guess;
}

/** Format an hour gap like "+16h", "−9½h", "Same time". */
export function formatGap(minutes: number): string {
  if (minutes === 0) return 'Same time';
  const sign = minutes > 0 ? '+' : '−';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const frac = m === 30 ? '½' : m === 45 ? '¾' : m === 15 ? '¼' : m ? `:${String(m).padStart(2, '0')}` : '';
  return `${sign}${h}${frac}h`;
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>();

export function formatTime(instant: number, timeZone: string, use24h: boolean): string {
  const key = `${timeZone}|${use24h}`;
  let f = timeFormatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(undefined, {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hourCycle: use24h ? 'h23' : 'h12',
    });
    timeFormatters.set(key, f);
  }
  return f.format(instant).replace(/\s?([AP])\.?M\.?/i, (_, x) => ` ${x.toLowerCase()}m`);
}

export function formatDate(instant: number, timeZone: string, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...opts,
  }).format(instant);
}

/** Parse "HH:MM" to minutes since midnight. */
export function parseHM(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Is minute-of-day `m` inside [start, end), handling ranges that wrap past midnight. */
export function inRange(m: number, start: number, end: number): boolean {
  if (start === end) return true;
  return start < end ? m >= start && m < end : m >= start || m < end;
}

export interface Transition {
  at: number; // first instant with the new offset
  before: number; // offset minutes
  after: number;
}

/** Next DST/offset change in `timeZone` within `withinDays` of `from`, or null. */
export function nextTransition(from: number, timeZone: string, withinDays = 14): Transition | null {
  const start = offsetMinutes(from, timeZone);
  let lo = from;
  for (let d = 1; d <= withinDays; d++) {
    const t = from + d * DAY;
    if (offsetMinutes(t, timeZone) !== start) {
      let hi = t;
      while (hi - lo > MINUTE) {
        const mid = lo + Math.max(1, Math.floor((hi - lo) / 2 / MINUTE)) * MINUTE;
        if (offsetMinutes(mid, timeZone) === start) lo = mid;
        else hi = mid;
      }
      return { at: hi, before: start, after: offsetMinutes(hi, timeZone) };
    }
    lo = t;
  }
  return null;
}

/** The device's own zone, e.g. for someone opening a shared link. */
export function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function isValidZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
