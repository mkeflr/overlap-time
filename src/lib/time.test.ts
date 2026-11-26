import { describe, expect, it } from 'vitest';
import { dayDiff, formatGap, inRange, nextTransition, offsetMinutes, startOfLocalDay, zoneParts, DAY } from './time';
import { findWindows, slotStatuses, statusAt } from './overlap';
import { DEFAULT_HOURS } from './storage';

const CBR = 'Australia/Sydney';
const utc = (s: string) => Date.parse(s + 'Z');

describe('offsets across both hemispheres’ DST', () => {
  it('Canberra summer (AEDT, +11) vs winter (AEST, +10)', () => {
    expect(offsetMinutes(utc('2026-01-15T00:00:00'), CBR)).toBe(660);
    expect(offsetMinutes(utc('2026-07-15T00:00:00'), CBR)).toBe(600);
  });

  it('gap to London swings between 9h and 11h through the year', () => {
    const gap = (t: number) => (offsetMinutes(t, CBR) - offsetMinutes(t, 'Europe/London')) / 60;
    expect(gap(utc('2026-01-15T00:00:00'))).toBe(11); // AEDT vs GMT
    expect(gap(utc('2026-07-15T00:00:00'))).toBe(9); // AEST vs BST
    expect(gap(utc('2026-10-20T00:00:00'))).toBe(10); // AEDT vs BST (mismatch window)
  });

  it('handles half-hour zones', () => {
    expect(offsetMinutes(utc('2026-03-01T00:00:00'), 'Asia/Kolkata')).toBe(330);
    expect(formatGap(330 - 660)).toBe('−5½h');
  });
});

describe('day labels', () => {
  it('Los Angeles is "yesterday" on Canberra morning', () => {
    const t = utc('2026-11-26T22:00:00'); // 9am Fri 27 Nov in Canberra
    expect(zoneParts(t, CBR).day).toBe(27);
    expect(dayDiff(t, 'America/Los_Angeles', CBR)).toBe(-1);
    expect(dayDiff(t, 'Pacific/Auckland', CBR)).toBe(0);
  });
});

describe('nextTransition', () => {
  it('finds Canberra’s first-Sunday-of-October spring forward', () => {
    const t = nextTransition(utc('2026-09-25T00:00:00'), CBR, 14)!;
    expect(t).not.toBeNull();
    expect(t.before).toBe(600);
    expect(t.after).toBe(660);
    expect(new Date(t.at).toISOString()).toBe('2026-10-03T16:00:00.000Z'); // 2am AEST Sun 4 Oct
  });

  it('finds US fall back', () => {
    const t = nextTransition(utc('2026-10-28T00:00:00'), 'America/New_York', 14)!;
    expect(t.after - t.before).toBe(-60);
  });

  it('returns null when no change is coming', () => {
    expect(nextTransition(utc('2026-06-01T00:00:00'), 'Asia/Tokyo', 14)).toBeNull();
  });
});

describe('startOfLocalDay', () => {
  it('is local midnight, even on a DST day', () => {
    const s = startOfLocalDay(utc('2026-10-04T05:00:00'), CBR);
    const p = zoneParts(s, CBR);
    expect([p.day, p.hour, p.minute]).toEqual([4, 0, 0]);
  });
});

describe('hours & overlap', () => {
  it('inRange wraps past midnight', () => {
    expect(inRange(23 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(inRange(3 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(inRange(12 * 60, 22 * 60, 6 * 60)).toBe(false);
  });

  it('night-owl hours (awake till 1am) are respected', () => {
    const owl = { ...DEFAULT_HOURS, awakeStart: '10:00', awakeEnd: '01:00', works: false };
    expect(statusAt(utc('2026-01-01T00:30:00'), 'UTC', owl)).not.toBe('asleep');
    expect(statusAt(utc('2026-01-01T03:00:00'), 'UTC', owl)).toBe('asleep');
  });

  it('work hours only apply on weekdays', () => {
    const h = DEFAULT_HOURS;
    expect(statusAt(utc('2026-11-25T12:00:00'), 'UTC', h)).toBe('working'); // Wed
    expect(statusAt(utc('2026-11-28T12:00:00'), 'UTC', h)).toBe('free'); // Sat
  });

  it('finds the Canberra evening / London morning window', () => {
    const dayStart = startOfLocalDay(utc('2026-11-28T01:00:00'), CBR); // Sat 28 Nov in Canberra
    const st = slotStatuses(dayStart, [
      { timeZone: CBR, hours: DEFAULT_HOURS },
      { timeZone: 'Europe/London', hours: DEFAULT_HOURS },
    ]);
    const w = findWindows(st, true);
    expect(w.length).toBeGreaterThan(0);
    const start = zoneParts(dayStart + w[0].startSlot * 15 * 60_000, CBR);
    // London wakes 7am = 6pm Canberra (AEDT, +11 vs GMT)
    expect(start.hour).toBe(18);
    expect(w[0].endSlot - w[0].startSlot).toBe(18); // 6pm–10:30pm
    expect(DAY).toBe(86_400_000);
  });
});
