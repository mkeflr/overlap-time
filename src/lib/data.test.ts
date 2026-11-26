import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, mergePlaces, normalizeData, peopleToPlaces, sanitizePlace } from './storage';
import { decodeHash, decodeShare, encodeShare, encodeState, sameBoard } from './share';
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

describe('URL state (v3) and old share links', () => {
  const settings = { myName: 'Alex', homeCity: 'Canberra', homeZone: 'Australia/Sydney', myHours: DEFAULT_HOURS, use24h: true, theme: 'dark' as const };
  const data = {
    version: 2 as const,
    settings,
    places: [place('Zürich', 'Europe/Zurich', ['Zoë 👵', 'Lukas'], { label: 'Family', emoji: '🇨🇭' }), place('London', 'Europe/London', ['Mum'])],
  };
  const pinned = Date.parse('2026-11-27T08:00:00Z');

  for (const compress of [true, false]) {
    it(`round-trips settings, cities and the selected hour (${compress ? 'compressed' : 'plain'})`, async () => {
      const frag = await encodeState(data, pinned, { compress });
      expect(frag.startsWith(compress ? 'b=' : 'u=')).toBe(true);
      const back = (await decodeHash('#' + frag))!;
      expect(back.pinned).toBe(pinned);
      expect(back.from).toBe('Alex');
      expect(back.data.settings).toMatchObject({ homeZone: 'Australia/Sydney', use24h: true, theme: 'dark' });
      expect(sameBoard(back.data, data)).toBe(true);
      expect(back.data.places[0]).toMatchObject({ city: 'Zürich', label: 'Family', emoji: '🇨🇭', people: ['Zoë 👵', 'Lukas'] });
    });
  }

  it('compresses a 30-city board to a shareable length', async () => {
    const big = { ...data, places: Array.from({ length: 30 }, (_, i) => place(`City ${i}`, 'Europe/London', ['Ann', 'Bob', 'Cat'])) };
    expect((await encodeState(big, null)).length).toBeLessThan(1200);
  });

  it('has no selected hour when none is pinned', async () => {
    expect((await decodeHash('#' + (await encodeState(data, null))))!.pinned).toBeNull();
  });

  it('still opens old Close By (v1) links, grouping people into cities', async () => {
    const H = ['07:00', '22:30', 1, '09:00', '17:00'];
    const v1 = { f: 'Mike', p: [['Mum', '👵', '#f06292', 'Dublin', 'Europe/Dublin', ...H], ['Dad', '👴', '#7986cb', 'Dublin', 'Europe/Dublin', ...H]] };
    const back = (await decodeHash('#share=' + Buffer.from(JSON.stringify(v1)).toString('base64url')))!;
    expect(back.legacy).toBe(true);
    expect(back.data.places).toHaveLength(1);
    expect(back.data.places[0]).toMatchObject({ city: 'Dublin', people: ['Mum', 'Dad'] });
  });

  it('still opens v2 share links', async () => {
    const tok = encodeShare({ from: 'Alex', places: data.places });
    expect((await decodeHash('#share=' + tok))!.data.places.map((p) => p.city)).toEqual(['Zürich', 'London']);
  });

  it('ignores garbage', async () => {
    expect(await decodeHash('#b=!!!')).toBeNull();
    expect(await decodeHash('#b=AAAA')).toBeNull();
    expect(await decodeHash('#nothing')).toBeNull();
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
