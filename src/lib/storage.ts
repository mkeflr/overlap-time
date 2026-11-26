import type { AppData, Hours, LegacyPerson, Place, Settings } from './types';
import { isValidZone } from './time';
import { CITIES } from '../data/cities';

const KEY = 'overlap:v2';
const LEGACY_KEY = 'closeby:v1'; // left in place as a backup after migrating

export const DEFAULT_HOURS: Hours = {
  awakeStart: '07:00',
  awakeEnd: '22:30',
  works: true,
  workStart: '09:00',
  workEnd: '17:00',
};

export const DEFAULT_SETTINGS: Settings = {
  myName: '',
  homeCity: 'Canberra',
  homeZone: 'Australia/Sydney',
  myHours: { ...DEFAULT_HOURS },
  use24h: false,
  theme: 'auto',
};

export const PALETTE = ['#ff8a65', '#f06292', '#ba68c8', '#7986cb', '#4fc3f7', '#4db6ac', '#aed581', '#ffd54f'];
export const EMOJI_GROUPS: { name: string; emojis: string[] }[] = [
  { name: 'People', emojis: ['👵', '👴', '👩', '👨', '🧑', '👧', '👦', '👶', '🧒', '👱‍♀️', '👱', '🧔', '👩‍🦰', '👨‍🦱', '👩‍🦳', '👨‍🦳', '👪', '👨‍👩‍👧', '👨‍👩‍👦', '👩‍👩‍👧', '👨‍👨‍👦', '👫', '👭', '👬', '💑', '🧑‍🤝‍🧑', '🤰', '🧑‍🎓', '🧑‍💻', '🧑‍🍳', '🧑‍⚕️', '🧑‍🏫'] },
  { name: 'Places', emojis: ['🏡', '🏠', '🏘️', '🏙️', '🌆', '🌃', '🏖️', '🏝️', '🏔️', '⛰️', '🏕️', '🏞️', '🌉', '🗼', '🗽', '🏰', '🏯', '⛪', '🕌', '🛕', '🏫', '🏥', '🏢', '🌍', '🌏', '🌎', '🗺️', '🧭'] },
  { name: 'Hearts', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🤎', '🖤', '🤍', '💕', '💞', '💓', '💗', '💖', '💝', '🫶', '🤗', '😊', '🥰', '😎', '🤓', '🥳', '😴', '👋'] },
  { name: 'Nature', emojis: ['🌻', '🌸', '🌷', '🌹', '🌼', '🍀', '🌳', '🌲', '🌴', '🌵', '🍁', '🍂', '🌊', '☀️', '🌤️', '⛅', '🌧️', '❄️', '⛄', '🌙', '⭐', '🌟', '🌈', '🔥'] },
  { name: 'Animals', emojis: ['🐶', '🐱', '🐰', '🐻', '🐼', '🐨', '🦘', '🦊', '🐮', '🐷', '🐑', '🐴', '🦄', '🐔', '🐧', '🦆', '🦉', '🐢', '🐠', '🐬', '🐳', '🦋', '🐝', '🐞'] },
  { name: 'Food', emojis: ['☕', '🍵', '🧋', '🍷', '🍺', '🥂', '🍰', '🧁', '🍪', '🍩', '🥐', '🥖', '🧀', '🍕', '🍔', '🌮', '🍜', '🍣', '🥟', '🍛', '🍎', '🍓', '🥑', '🍉'] },
  { name: 'Activities', emojis: ['⚽', '🏀', '🏈', '🏉', '🎾', '🏏', '⛳', '🏄', '🚴', '🏃', '🧘', '🎣', '🎸', '🎹', '🎻', '🥁', '🎤', '🎨', '📚', '🎓', '💼', '🎮', '🎲', '🧩', '✈️', '🚗', '🚂', '⛵', '🎄', '🎁', '🎉', '🎂'] },
  { name: 'Flags', emojis: ['🇦🇺', '🇳🇿', '🇬🇧', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', '🏴󠁧󠁢󠁷󠁬󠁳󠁿', '🇮🇪', '🇺🇸', '🇨🇦', '🇲🇽', '🇧🇷', '🇦🇷', '🇨🇱', '🇨🇴', '🇫🇷', '🇩🇪', '🇮🇹', '🇪🇸', '🇵🇹', '🇳🇱', '🇧🇪', '🇨🇭', '🇦🇹', '🇸🇪', '🇳🇴', '🇩🇰', '🇫🇮', '🇵🇱', '🇬🇷', '🇹🇷', '🇮🇳', '🇨🇳', '🇯🇵', '🇰🇷', '🇸🇬', '🇲🇾', '🇮🇩', '🇵🇭', '🇹🇭', '🇻🇳', '🇭🇰', '🇦🇪', '🇮🇱', '🇿🇦', '🇰🇪', '🇳🇬', '🇪🇬', '🇫🇯'] },
];
/** Rotating defaults so each new city starts with a different icon. */
export const DEFAULT_ICONS = ['🏡', '💛', '🌻', '🌊', '☕', '🎸', '🐶', '🌍', '🍰', '⚽'];

/** Keep only the first visible character (handles multi-part emoji like families and flags). */
export function firstGrapheme(s: string): string {
  const t = s.trim();
  if (!t) return '';
  try {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return seg.segment(t)[Symbol.iterator]().next().value?.segment ?? '';
  } catch {
    return [...t].slice(0, 2).join('');
  }
}

export const MAX_NAMES = 50;

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

const hm = (v: unknown, d: string) => (typeof v === 'string' && /^\d{1,2}:\d{2}$/.test(v) ? v : d);
const str = (v: unknown, max: number, d = '') => (typeof v === 'string' ? v.trim().slice(0, max) : d);

/** Trim, drop blanks, and de-duplicate names (case-insensitive), keeping first spelling. */
export function cleanNames(names: unknown): string[] {
  if (!Array.isArray(names)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of names) {
    const s = str(n, 40);
    if (!s || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push(s);
  }
  return out.slice(0, MAX_NAMES);
}

export function sanitizePlace(raw: Partial<Place> | null | undefined, i = 0): Place | null {
  if (!raw || typeof raw.timeZone !== 'string' || !isValidZone(raw.timeZone)) return null;
  const city = str(raw.city, 60) || raw.timeZone.split('/').pop()!.replace(/_/g, ' ');
  // Older data had no country: fill it in from the curated list when the city is known.
  const country =
    str(raw.country, 60) ||
    CITIES.find((c) => c.timeZone === raw.timeZone && c.name.toLowerCase() === city.toLowerCase())?.country ||
    '';
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId(),
    city,
    country,
    timeZone: raw.timeZone,
    emoji: firstGrapheme(str(raw.emoji, 32)) || DEFAULT_ICONS[i % DEFAULT_ICONS.length],
    color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : PALETTE[i % PALETTE.length],
    label: str(raw.label, 30),
    people: cleanNames(raw.people),
    awakeStart: hm(raw.awakeStart, DEFAULT_HOURS.awakeStart),
    awakeEnd: hm(raw.awakeEnd, DEFAULT_HOURS.awakeEnd),
    works: typeof raw.works === 'boolean' ? raw.works : DEFAULT_HOURS.works,
    workStart: hm(raw.workStart, DEFAULT_HOURS.workStart),
    workEnd: hm(raw.workEnd, DEFAULT_HOURS.workEnd),
  };
}

export const placeKey = (p: { city: string; timeZone: string }) => `${p.timeZone}|${p.city.trim().toLowerCase()}`;

/** Find a place with the same city + zone. */
export function findSamePlace(places: Place[], p: { city: string; timeZone: string }): Place | undefined {
  const k = placeKey(p);
  return places.find((x) => placeKey(x) === k);
}

/**
 * Merge `incoming` into `existing`: same city+zone → names are combined into the existing card;
 * otherwise the place is appended. Existing cards keep their own colour/hours.
 */
export function mergePlaces(existing: Place[], incoming: Place[]): Place[] {
  const out = existing.map((p) => ({ ...p, people: [...p.people] }));
  for (const inc of incoming) {
    const same = findSamePlace(out, inc);
    if (same) same.people = cleanNames([...same.people, ...inc.people]);
    else out.push({ ...inc, people: cleanNames(inc.people) });
  }
  return out;
}

/** Group v1 people into places: one card per city, names merged; first person's look and hours win. */
export function peopleToPlaces(people: unknown[]): Place[] {
  let places: Place[] = [];
  people.forEach((raw, i) => {
    const p = raw as Partial<LegacyPerson>;
    if (!p || typeof p.timeZone !== 'string') return;
    const place = sanitizePlace(
      {
        city: p.city,
        timeZone: p.timeZone,
        emoji: p.emoji,
        color: p.color,
        people: p.name ? [p.name] : [],
        awakeStart: p.awakeStart,
        awakeEnd: p.awakeEnd,
        works: p.works,
        workStart: p.workStart,
        workEnd: p.workEnd,
      },
      i,
    );
    if (place) places = mergePlaces(places, [place]);
  });
  return places;
}

function sanitizeSettings(raw: Partial<Settings> | undefined): Settings {
  const s = { ...DEFAULT_SETTINGS, ...raw };
  if (!isValidZone(s.homeZone)) {
    s.homeZone = DEFAULT_SETTINGS.homeZone;
    s.homeCity = DEFAULT_SETTINGS.homeCity;
  }
  s.myHours = { ...DEFAULT_HOURS, ...s.myHours };
  return s;
}

/** Turn any saved/backup JSON (v1 or v2) into current AppData. */
export function normalizeData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as { settings?: Partial<Settings>; places?: unknown[]; people?: unknown[] };
  const places = Array.isArray(d.places)
    ? d.places.map((p, i) => sanitizePlace(p as Partial<Place>, i)).filter((p): p is Place => !!p)
    : Array.isArray(d.people)
      ? peopleToPlaces(d.people)
      : null;
  if (!places) return null;
  return { version: 2, settings: sanitizeSettings(d.settings), places };
}

export function load(): AppData | null {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    return raw ? normalizeData(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function save(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked — nothing sensible to do */
  }
}
