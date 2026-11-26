import type { Hours, Status } from './types';
import { inRange, MINUTE, parseHM, zoneParts } from './time';

export const SLOT_MINUTES = 15;
export const SLOTS_PER_DAY = (24 * 60) / SLOT_MINUTES;

/** What someone is probably doing at `instant`, given their usual hours. Work applies Mon–Fri. */
export function statusAt(instant: number, timeZone: string, h: Hours): Status {
  const p = zoneParts(instant, timeZone);
  const m = p.hour * 60 + p.minute;
  const wake = parseHM(h.awakeStart);
  const sleep = parseHM(h.awakeEnd);
  if (!inRange(m, wake, sleep)) return 'asleep';
  const weekday = p.weekday >= 1 && p.weekday <= 5;
  if (h.works && weekday && inRange(m, parseHM(h.workStart), parseHM(h.workEnd))) return 'working';
  if (inRange(m, wake, (wake + 60) % 1440)) return 'waking';
  if (inRange(m, (sleep - 60 + 1440) % 1440, sleep)) return 'winding';
  return 'free';
}

export const STATUS_LABEL: Record<Status, string> = {
  asleep: 'Asleep',
  waking: 'Just woke up',
  working: 'At work',
  free: 'Free',
  winding: 'Winding down',
};

export interface Participant {
  timeZone: string;
  hours: Hours;
}

/** Is a status acceptable for a call? */
export function isGood(s: Status, freeOnly: boolean): boolean {
  if (s === 'asleep') return false;
  if (freeOnly && s === 'working') return false;
  return true;
}

/** Status of each participant for each slot starting at `dayStart`. */
export function slotStatuses(dayStart: number, participants: Participant[]): Status[][] {
  return participants.map((pt) =>
    Array.from({ length: SLOTS_PER_DAY }, (_, i) =>
      statusAt(dayStart + i * SLOT_MINUTES * MINUTE, pt.timeZone, pt.hours),
    ),
  );
}

export interface Window {
  startSlot: number;
  endSlot: number; // exclusive
}

/** Runs of consecutive slots where everyone is in a good state, longest first. */
export function findWindows(statuses: Status[][], freeOnly: boolean): Window[] {
  const good = Array.from({ length: SLOTS_PER_DAY }, (_, i) =>
    statuses.every((row) => isGood(row[i], freeOnly)),
  );
  const windows: Window[] = [];
  let start = -1;
  for (let i = 0; i <= SLOTS_PER_DAY; i++) {
    if (i < SLOTS_PER_DAY && good[i]) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      windows.push({ startSlot: start, endSlot: i });
      start = -1;
    }
  }
  return windows.sort((a, b) => b.endSlot - b.startSlot - (a.endSlot - a.startSlot) || a.startSlot - b.startSlot);
}
