import { CITIES, type City } from '../data/cities';

export type { City };

interface Indexed {
  c: City;
  n: string; // normalised name
  country: string; // normalised
  rank: number; // 0 curated, 1 world list, 2 raw IANA zone
}

export const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").toLowerCase().trim();

const index = (cities: City[], rank: number): Indexed[] =>
  cities.map((c) => ({ c, n: norm(c.name), country: norm(`${c.region ?? ''} ${c.country}`), rank }));

const curated = index(CITIES, 0);
let world: Indexed[] = [];
let zones: Indexed[] | null = null;

interface WorldJson {
  z: string[];
  c: [string, string, string, number, number][];
}

/** Install the big city list (lazy-loaded chunk in the app; passed directly in tests). */
export function setWorldCities(data: WorldJson): void {
  world = index(
    data.c.map(([name, region, country, zi, pop]) => ({ name, region: region || undefined, country, timeZone: data.z[zi], pop })),
    1,
  );
}

let loading: Promise<void> | null = null;
export function loadWorldCities(): Promise<void> {
  loading ??= import('../data/world-cities.json').then((m) => setWorldCities((m.default ?? m) as unknown as WorldJson));
  return loading;
}
export const worldLoaded = () => world.length > 0;

function zoneEntries(): Indexed[] {
  if (!zones) {
    let list: string[] = [];
    try {
      list = Intl.supportedValuesOf('timeZone');
    } catch {
      list = [];
    }
    zones = index(
      list.map((z) => ({ name: z.split('/').pop()!.replace(/_/g, ' '), country: z.split('/')[0].replace(/_/g, ' '), timeZone: z })),
      2,
    );
  }
  return zones;
}

/** 0 = exact, 1 = starts with, 2 = word starts with, 3 = contains, 4 = country/region; -1 = no match. */
function score(e: Indexed, q: string): number {
  if (e.n === q) return 0;
  if (e.n.startsWith(q)) return 1;
  if (e.n.includes(' ' + q) || e.n.includes('-' + q)) return 2;
  if (q.length >= 3 && e.n.includes(q)) return 3;
  if (q.length >= 3 && e.country.split(/\s+/).some((w) => w.startsWith(q))) return 4;
  return -1;
}

export function searchCities(query: string, limit = 10): City[] {
  const q = norm(query);
  if (!q) return [];
  const hits: { e: Indexed; s: number }[] = [];
  for (const list of [curated, world, zoneEntries()])
    for (const e of list) {
      const s = score(e, q);
      if (s >= 0) hits.push({ e, s });
    }
  hits.sort((a, b) => a.s - b.s || a.e.rank - b.e.rank || (b.e.c.pop ?? 0) - (a.e.c.pop ?? 0));
  const seen = new Set<string>();
  const curatedDup = new Set<string>(); // curated entry shown → hide the single biggest world twin
  const out: City[] = [];
  for (const { e } of hits) {
    const nz = `${e.n}|${e.c.timeZone}`;
    if (e.rank === 1 && curatedDup.has(nz)) {
      curatedDup.delete(nz);
      continue;
    }
    // Keep same-named towns in different regions (Springfield IL vs MO); raw zones only once.
    const k = e.rank === 1 ? `${nz}|${e.c.region ?? ''}|${e.c.country}` : nz;
    if (seen.has(k) || (e.rank === 2 && seen.has(nz + '|any'))) continue;
    seen.add(k);
    seen.add(nz + '|any');
    if (e.rank === 0) curatedDup.add(nz);
    out.push(e.c);
    if (out.length >= limit) break;
  }
  return out;
}
