// Sky colours by local hour, interpolated, for card backgrounds.

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

// [hour, top colour, bottom colour]
const STOPS: [number, string, string][] = [
  [0, '#0b1030', '#1c1f4a'],
  [4.5, '#141a45', '#2b2d63'],
  [6, '#3b3a78', '#e8846b'],
  [7.5, '#5f8fd6', '#ffc28a'],
  [10, '#3f8fe0', '#9fd2ff'],
  [14, '#2f84dc', '#8cc8ff'],
  [17, '#4a7ccc', '#ffc27a'],
  [18.75, '#5b4a9a', '#ff8a5c'],
  [20, '#2b2a6b', '#7a4a8c'],
  [21.5, '#141a45', '#262a5e'],
  [24, '#0b1030', '#1c1f4a'],
];

function mix(a: RGB, b: RGB, t: number): string {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function skyColors(hour: number): { top: string; bottom: string } {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [h0, t0, b0] = STOPS[i];
    const [h1, t1, b1] = STOPS[i + 1];
    if (h >= h0 && h <= h1) {
      const t = (h - h0) / (h1 - h0);
      return { top: mix(hex(t0), hex(t1), t), bottom: mix(hex(b0), hex(b1), t) };
    }
  }
  return { top: STOPS[0][1], bottom: STOPS[0][2] };
}

export function skyGradient(hour: number): string {
  const { top, bottom } = skyColors(hour);
  return `linear-gradient(160deg, ${top} 0%, ${bottom} 100%)`;
}

/** Sun/moon glyph position: 0..1 across the sky during the day, null at night. */
export function isDaytime(hour: number): boolean {
  return hour >= 6.25 && hour < 19.5;
}
