import { describe, expect, it } from 'vitest';
import { awakeShare, currentHomeHour, upcomingHours } from './hours';
import { HOUR, zoneParts } from './time';
import { DEFAULT_HOURS } from './storage';

const utc = (s: string) => Date.parse(s + 'Z');
const CBR = 'Australia/Sydney';

describe('upcomingHours', () => {
  it('gives 48 hourly slots starting at the next top of the home hour', () => {
    const now = utc('2026-11-26T01:37:12'); // 12:37 pm Thu in Canberra (AEDT)
    const hs = upcomingHours(now, CBR, false);
    expect(hs).toHaveLength(48);
    expect(zoneParts(hs[0].at, CBR)).toMatchObject({ hour: 13, minute: 0 });
    expect(hs[0].label).toBe('1p');
    expect(hs[1].at - hs[0].at).toBe(HOUR);
  });

  it('marks home midnights with Tomorrow, then the weekday', () => {
    const hs = upcomingHours(utc('2026-11-26T01:37:00'), CBR, false); // Thu 12:37pm
    const marked = hs.filter((h) => h.dayLabel);
    expect(marked.map((h) => [h.dayLabel, h.label])).toEqual([
      ['Tomorrow', '12a'],
      ['Sat', '12a'],
    ]);
  });

  it('works for a half-hour home zone (Adelaide, UTC+10:30)', () => {
    const now = utc('2026-11-26T01:10:00'); // 11:40 am in Adelaide
    expect(zoneParts(currentHomeHour(now, 'Australia/Adelaide'), 'Australia/Adelaide')).toMatchObject({ hour: 11, minute: 0 });
    const first = upcomingHours(now, 'Australia/Adelaide', true)[0];
    expect(zoneParts(first.at, 'Australia/Adelaide')).toMatchObject({ hour: 12, minute: 0 });
    expect(first.label).toBe('12');
  });

  it('skips the missing hour when clocks go forward (Canberra, Sun 4 Oct 2026)', () => {
    const hs = upcomingHours(utc('2026-10-03T14:20:00'), CBR, false); // 12:20am AEST
    expect(hs.slice(0, 3).map((h) => h.label)).toEqual(['1a', '3a', '4a']);
  });
});

describe('awakeShare', () => {
  it('counts who is awake', () => {
    const at = utc('2026-11-26T08:00:00'); // 7pm Canberra, 8am London, 3am New York
    const s = awakeShare(at, [
      { timeZone: CBR, hours: DEFAULT_HOURS },
      { timeZone: 'Europe/London', hours: DEFAULT_HOURS },
      { timeZone: 'America/New_York', hours: DEFAULT_HOURS },
    ]);
    expect(s).toEqual({ awake: 2, total: 3 });
  });
});
