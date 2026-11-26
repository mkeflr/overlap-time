import type { Hours } from './types';
import { HOUR, MINUTE, minuteOfDay, zoneParts } from './time';
import { statusAt } from './overlap';

export interface HourSlot {
  at: number; // instant at the top of a home-time hour
  hour: number; // 0-23 in home time
  label: string; // "6p" / "18"
  dayLabel?: string; // set on the first hour of a new home day: "Tomorrow", "Sat"
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function hourLabel(h: number, use24h: boolean): string {
  if (use24h) return String(h);
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}

/** Start of the current hour on the home clock (works for half-hour zones like Adelaide). */
export function currentHomeHour(now: number, homeZone: string): number {
  const floored = Math.floor(now / MINUTE) * MINUTE;
  return floored - (minuteOfDay(floored, homeZone) % 60) * MINUTE;
}

/** Floor any instant to its home-time hour. */
export const floorToHomeHour = currentHomeHour;

/** The next `count` whole hours on the home clock, after the current one. */
export function upcomingHours(now: number, homeZone: string, use24h: boolean, count = 48): HourSlot[] {
  const start = currentHomeHour(now, homeZone);
  const out: HourSlot[] = [];
  for (let k = 1; k <= count; k++) {
    const at = start + k * HOUR;
    const p = zoneParts(at, homeZone);
    const slot: HourSlot = { at, hour: p.hour, label: hourLabel(p.hour, use24h) };
    const prevDay = zoneParts(at - HOUR, homeZone).day;
    if (p.day !== prevDay) {
      slot.dayLabel = daysBetween(now, at, homeZone) === 1 ? 'Tomorrow' : WEEKDAY[p.weekday];
    }
    out.push(slot);
  }
  return out;
}

function daysBetween(a: number, b: number, tz: string): number {
  const pa = zoneParts(a, tz);
  const pb = zoneParts(b, tz);
  return Math.round((Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day)) / (24 * HOUR));
}

export interface Participant {
  timeZone: string;
  hours: Hours;
}

/** How many participants are awake (not asleep) at `at`. */
export function awakeShare(at: number, participants: Participant[]): { awake: number; total: number } {
  let awake = 0;
  for (const p of participants) if (statusAt(at, p.timeZone, p.hours) !== 'asleep') awake++;
  return { awake, total: participants.length };
}
