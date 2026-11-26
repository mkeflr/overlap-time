import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, mergePlaces, normalizeData, peopleToPlaces, sanitizePlace } from './storage';
import { buildPayload, decodeShare, encodeShare } from './share';
import { searchCities, setWorldCities } from './citySearch';
import type { Place } from './types';

const place = (city: string, timeZone: string, people: string[], extra: Partial<Place> = {}) =>
  sanitizePlace({ city, timeZone, people, ...extra })!;

describe('migration from people (v1) to cities (v2)', () => {
  const v1 = {
    version: 1,
    settings: { homeCity: 'Canberra', homeZone: 'Australia/Sydney' },
    people: [
      { name: 'Mum', city: 'London', timeZone: 'Europe/London', emoji: '👵', color: '#f06292', ...DEFAULT_HOURS, works: false },
      { name: 'Sam', city: 'New York', timeZone: 'America/New_York', ...DEFAULT_HOURS },
      { name: 'Dad', city: 'London', timeZone: 'Europe/London', emoji: '🎸', ...DEFAULT_HOURS },
      { name: 'mum', city: 'london', timeZone: 'Europe/London', ...DEFAULT_HOURS },
    ],
  };

  it('groups people in the same city into one card, first person’s look wins', () => {
    const d = normalizeData(v1)!;
    expect(d.version).toBe(2);
    expect(d.places.map((p) => p.city)).toEqual(['London', 'New York']);
    expect(d.places[0].people).toEqual(['Mum', 'Dad']); // "mum" de-duplicated
    expect(d.places[0].emoji).toBe('👵');
    expect(d.places[0].works).toBe(false);
    expect(d.places[0].country).toBe('United Kingdom'); // filled in from the city list
  });

  it('keeps v2 data as-is and drops invalid zones', () => {
    const d = normalizeData({ settings: {}, places: [place('Paris', 'Europe/Paris', ['Zoé']), { city: 'X', timeZone: 'Nope/Zone' }] })!;
    expect(d.places).toHaveLength(1);
    expect(d.places[0].people).toEqual(['Zoé']);
  });

  it('rejects junk', () => {
    expect(normalizeData(null)).toBeNull();
    expect(normalizeData({ hello: 1 })).toBeNull();
  });
});

describe('mergePlaces', () => {
  it('adds names to an existing card for the same city instead of duplicating it', () => {
    const out = mergePlaces([place('London', 'Europe/London', ['Mum'], { color: '#ff8a65' })], [place('London', 'Europe/London', ['Dad', 'Mum'])]);
    expect(out).toHaveLength(1);
    expect(out[0].people).toEqual(['Mum', 'Dad']);
    expect(out[0].color).toBe('#ff8a65');
  });

  it('treats same-named cities in different zones as different (London UK vs London, Ontario)', () => {
    expect(mergePlaces([place('London', 'Europe/London', [])], [place('London', 'America/Toronto', [])])).toHaveLength(2);
  });

  it('caps names at 50', () => {
    expect(place('Big', 'UTC', Array.from({ length: 80 }, (_, i) => `P${i}`)).people).toHaveLength(50);
  });
});

describe('share links', () => {
  const settings = { myName: 'Alex', homeCity: 'Canberra', homeZone: 'Australia/Sydney', myHours: DEFAULT_HOURS, use24h: false, theme: 'auto' as const };

  it('round-trips cities with names, including non-ASCII', () => {
    const payload = buildPayload(settings, [place('Zürich', 'Europe/Zurich', ['Zoë 👵', 'Lukas'], { label: 'Family' })]);
    expect(payload.places.map((p) => p.city)).toEqual(['Canberra', 'Zürich']);
    const back = decodeShare(encodeShare(payload))!;
    expect(back.from).toBe('Alex');
    expect(back.places[0].people).toEqual(['Alex']);
    expect(back.places[1]).toMatchObject({ city: 'Zürich', label: 'Family', people: ['Zoë 👵', 'Lukas'] });
  });

  it('puts the sharer on an existing card for their own city', () => {
    const payload = buildPayload(settings, [place('Canberra', 'Australia/Sydney', ['Jo'])]);
    expect(payload.places).toHaveLength(1);
    expect(payload.places[0].people).toEqual(['Alex', 'Jo']);
  });

  it('still opens old Close By (v1) links, grouping people into cities', () => {
    const H = ['07:00', '22:30', 1, '09:00', '17:00'];
    const v1 = { f: 'Mike', p: [['Mum', '👵', '#f06292', 'Dublin', 'Europe/Dublin', ...H], ['Dad', '👴', '#7986cb', 'Dublin', 'Europe/Dublin', ...H]] };
    const token = Buffer.from(JSON.stringify(v1)).toString('base64url');
    const back = decodeShare(token)!;
    expect(back.places).toHaveLength(1);
    expect(back.places[0]).toMatchObject({ city: 'Dublin', people: ['Mum', 'Dad'] });
  });

  it('rejects garbage', () => {
    expect(decodeShare('!!!')).toBeNull();
  });
});

describe('city search', () => {
  setWorldCities(JSON.parse(readFileSync('src/data/world-cities.json', 'utf8')));

  it('finds smaller towns', () => {
    for (const q of ['Wagga Wagga', 'Ballarat', 'Galway', 'Queanbeyan', 'Tamworth']) {
      expect(searchCities(q)[0]?.name, q).toBe(q);
    }
  });

  it('ranks the big London first, but still offers London, Ontario', () => {
    const r = searchCities('london');
    expect(r[0]).toMatchObject({ name: 'London', timeZone: 'Europe/London' });
    expect(r.some((c) => c.timeZone === 'America/Toronto')).toBe(true);
    expect(r.filter((c) => c.name === 'London' && c.timeZone === 'Europe/London')).toHaveLength(1);
  });

  it('keeps same-named towns in different regions apart', () => {
    const springs = searchCities('springfield').filter((c) => c.name === 'Springfield');
    expect(springs.length).toBeGreaterThanOrEqual(4);
    expect(new Set(springs.map((c) => c.region)).size).toBe(springs.length);
  });

  it('ignores accents', () => {
    expect(searchCities('sao paulo')[0].name).toBe('São Paulo');
    expect(searchCities('zurich')[0].timeZone).toBe('Europe/Zurich');
  });
});
