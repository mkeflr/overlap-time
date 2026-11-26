import type { Place, Settings } from './types';
import { mergePlaces, peopleToPlaces, sanitizePlace } from './storage';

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

/** Everything on the board, plus the sharer's own city (with their name) so recipients see them too. */
export function buildPayload(settings: Settings, places: Place[]): SharePayload {
  const home = sanitizePlace({
    city: settings.homeCity,
    timeZone: settings.homeZone,
    emoji: '🏡',
    color: '#ffb74d',
    people: [settings.myName || 'Me'],
    ...settings.myHours,
  });
  return { from: settings.myName, places: home ? mergePlaces([home], places) : places };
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

export function shareUrl(payload: SharePayload): string {
  const base = location.href.split('#')[0];
  return `${base}#share=${encodeShare(payload)}`;
}

export function readShareFromHash(): SharePayload | null {
  const m = location.hash.match(/share=([A-Za-z0-9_-]+)/);
  return m ? decodeShare(m[1]) : null;
}
