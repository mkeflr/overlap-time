import type { AppData, Place, Settings } from './types';
import { DEFAULT_HOURS, DEFAULT_SETTINGS, normalizeData, peopleToPlaces, sanitizePlace } from './storage';
import { MINUTE } from './time';

export interface SharePayload {
  from: string;
  places: Place[];
}

function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeShare(payload: SharePayload): string {
  // Short keys and positional arrays keep the link compact.
  const compact = {
    v: 2,
    f: payload.from,
    p: payload.places.map((p) => [
      p.city, p.country, p.timeZone, p.emoji, p.color, p.label, p.people,
      p.awakeStart, p.awakeEnd, p.works ? 1 : 0, p.workStart, p.workEnd,
    ]),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeShare(token: string): SharePayload | null {
  try {
    const c = JSON.parse(fromBase64Url(token));
    if (!Array.isArray(c.p)) return null;
    const rows = c.p.filter(Array.isArray).slice(0, 100) as unknown[][];
    let places: Place[];
    if (c.v === 2) {
      places = rows
        .map((a, i) =>
          sanitizePlace(
            {
              city: a[0] as string, country: a[1] as string, timeZone: a[2] as string,
              emoji: a[3] as string, color: a[4] as string, label: a[5] as string, people: a[6] as string[],
              awakeStart: a[7] as string, awakeEnd: a[8] as string, works: !!a[9],
              workStart: a[10] as string, workEnd: a[11] as string,
            },
            i,
          ),
        )
        .filter((p): p is Place => !!p);
    } else {
      // v1 (Close By) links: one row per person → grouped into cities.
      places = peopleToPlaces(
        rows.map((a) => ({
          name: a[0], emoji: a[1], color: a[2], city: a[3], timeZone: a[4],
          awakeStart: a[5], awakeEnd: a[6], works: !!a[7], workStart: a[8], workEnd: a[9],
        })),
      );
    }
    return { from: String(c.f ?? '').slice(0, 40), places };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// v3: the whole board (settings + places + selected hour) lives in the URL hash.
// `#b=` is deflate-compressed; `#u=` is the uncompressed fallback. Never sent to the server.

const placeRow = (p: Place) => [
  p.city, p.country, p.timeZone, p.emoji, p.color, p.label, p.people,
  p.awakeStart, p.awakeEnd, p.works ? 1 : 0, p.workStart, p.workEnd,
];

function rowToPlace(a: unknown[], i: number): Place | null {
  return sanitizePlace(
    {
      city: a[0] as string, country: a[1] as string, timeZone: a[2] as string,
      emoji: a[3] as string, color: a[4] as string, label: a[5] as string, people: a[6] as string[],
      awakeStart: a[7] as string, awakeEnd: a[8] as string, works: !!a[9],
      workStart: a[10] as string, workEnd: a[11] as string,
    },
    i,
  );
}

/** Compact, id-free form of a board — also used to compare boards. */
export function packBoard(data: AppData) {
  const s = data.settings;
  const h = s.myHours;
  return {
    v: 3,
    s: [s.myName, s.homeCity, s.homeZone, h.awakeStart, h.awakeEnd, h.works ? 1 : 0, h.workStart, h.workEnd, s.use24h ? 1 : 0, s.theme],
    p: data.places.map(placeRow),
  };
}

export const sameBoard = (a: AppData, b: AppData) => JSON.stringify(packBoard(a)) === JSON.stringify(packBoard(b));

export interface UrlState {
  data: AppData;
  pinned: number | null;
  from: string;
  /** Old `#share=` link: carries cities only, no settings of the sender's. */
  legacy?: boolean;
}

function unpackBoard(c: { s?: unknown[]; p?: unknown[]; t?: number }): UrlState | null {
  if (!Array.isArray(c.s) || !Array.isArray(c.p)) return null;
  const [myName, homeCity, homeZone, aS, aE, works, wS, wE, use24h, theme] = c.s;
  const data = normalizeData({
    settings: {
      myName: typeof myName === 'string' ? myName.slice(0, 40) : '',
      homeCity,
      homeZone,
      myHours: { ...DEFAULT_HOURS, awakeStart: aS, awakeEnd: aE, works: !!works, workStart: wS, workEnd: wE },
      use24h: !!use24h,
      theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    },
    places: [],
  });
  if (!data) return null;
  data.places = (c.p.filter(Array.isArray) as unknown[][])
    .slice(0, 100)
    .map(rowToPlace)
    .filter((p): p is Place => !!p);
  const pinned = typeof c.t === 'number' && Number.isFinite(c.t) ? c.t * MINUTE : null;
  return { data, pinned, from: data.settings.myName };
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

function bytesToB64url(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlToBytes(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Hash fragment (without '#') for a board and optional selected hour. */
export async function encodeState(data: AppData, pinned: number | null, opts: { compress?: boolean } = {}): Promise<string> {
  const obj: Record<string, unknown> = packBoard(data);
  if (pinned !== null) obj.t = Math.round(pinned / MINUTE);
  const json = new TextEncoder().encode(JSON.stringify(obj));
  if (opts.compress !== false && typeof CompressionStream === 'function') {
    try {
      return 'b=' + bytesToB64url(await pipe(json, new CompressionStream('deflate-raw')));
    } catch {
      /* fall through */
    }
  }
  return 'u=' + bytesToB64url(json);
}

/** Read a board from a URL hash: v3 (`b=`/`u=`) or an older `share=` link (places only). */
export async function decodeHash(hash: string): Promise<UrlState | null> {
  try {
    const h = hash.replace(/^#/, '');
    let m = h.match(/(?:^|&)b=([A-Za-z0-9_-]+)/);
    if (m) {
      const json = new TextDecoder().decode(await pipe(b64urlToBytes(m[1]), new DecompressionStream('deflate-raw')));
      return unpackBoard(JSON.parse(json));
    }
    m = h.match(/(?:^|&)u=([A-Za-z0-9_-]+)/);
    if (m) return unpackBoard(JSON.parse(new TextDecoder().decode(b64urlToBytes(m[1]))));
    m = h.match(/(?:^|&)share=([A-Za-z0-9_-]+)/);
    if (m) {
      const legacy = decodeShare(m[1]);
      if (!legacy) return null;
      return {
        data: { version: 2, settings: { ...DEFAULT_SETTINGS, myName: legacy.from }, places: legacy.places },
        pinned: null,
        from: legacy.from,
        legacy: true,
      };
    }
  } catch {
    /* bad link */
  }
  return null;
}

/** The sender's own city as a card (with their name), for adding a shared board to yours. */
export function senderPlace(settings: Settings): Place | null {
  return sanitizePlace({
    city: settings.homeCity,
    timeZone: settings.homeZone,
    emoji: '🏡',
    color: '#ffb74d',
    people: [settings.myName || 'Them'],
    ...settings.myHours,
  });
}

export const hasStateInHash = (hash: string) => /(?:^|[#&])(b|u|share)=/.test(hash);

