// Generates PWA icons (sky gradient + globe with a clock hand) as PNGs, no dependencies.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.max(0, Math.min(1, v));
const top = [27, 31, 74], mid = [91, 74, 154], bot = [255, 138, 92];

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function render(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const c = size / 2, ring = size * 0.035;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const t = y / size;
      let col = t < 0.6 ? top.map((v, i) => lerp(v, mid[i], t / 0.6)) : mid.map((v, i) => lerp(v, bot[i], (t - 0.6) / 0.4));
      // Globe (outline, latitudes, meridian) with a single coral clock hand pointing to ~2 o'clock.
      const px = x + 0.5, py = y + 0.5, R = size * 0.31, line = size * 0.022;
      const dx = px - c, dy = py - c, d = Math.hypot(dx, dy);
      const inside = clamp(R - d + 0.5);
      const outline = clamp(ring / 2 - Math.abs(d - R) + 0.5);
      const hLine = (yy) => clamp(line / 2 - Math.abs(py - yy) + 0.5) * inside;
      const lat = Math.max(hLine(c), hLine(c - R * 0.5), hLine(c + R * 0.5));
      const rx = R * 0.48, e = Math.hypot(dx / rx, dy / R);
      const meridian = clamp(line / 2 - Math.abs(e - 1) * rx + 0.5) * inside;
      const vert = clamp(line / 2 - Math.abs(dx) + 0.5) * inside;
      const grid = Math.max(lat, meridian, vert) * 0.5;
      const ang = Math.PI / 3, hx = c + Math.sin(ang) * R * 0.78, hy = c - Math.cos(ang) * R * 0.78;
      const hand = clamp(size * 0.03 - distToSeg(px, py, c, c, hx, hy) + 0.5);
      const dot = clamp(size * 0.05 - d + 0.5);
      col = col.map((v) => lerp(v, 255, inside * 0.1));
      col = col.map((v) => lerp(v, 255, Math.max(grid, outline)));
      col = col.map((v, i) => lerp(v, [255, 158, 122][i], Math.max(hand, dot)));
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2]; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync('public/icon-192.png', render(192));
writeFileSync('public/icon-512.png', render(512));
writeFileSync('public/apple-touch-icon.png', render(180));
writeFileSync(
  'public/icon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f4a"/><stop offset=".6" stop-color="#5b4a9a"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/><defs><clipPath id="k"><circle cx="32" cy="32" r="19.8"/></clipPath></defs><circle cx="32" cy="32" r="19.8" fill="#fff" fill-opacity=".1"/><g clip-path="url(#k)" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none"><path d="M10 32h44M10 22.1h44M10 41.9h44M32 10v44"/><ellipse cx="32" cy="32" rx="9.5" ry="19.8"/></g><circle cx="32" cy="32" r="19.8" fill="none" stroke="#fff" stroke-width="2.3"/><path d="M32 32l13.4-7.7" stroke="#ff9e7a" stroke-width="3.8" stroke-linecap="round"/><circle cx="32" cy="32" r="3.2" fill="#ff9e7a"/></svg>`,
);
console.log('icons written');
