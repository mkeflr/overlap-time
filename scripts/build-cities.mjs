// Compacts the `city-timezones` dataset (MIT) into src/data/world-cities.json.
// Format: { z: [zones], c: [[name, region, country, zoneIndex, population], ...] } sorted by population.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { cityMapping } = createRequire(import.meta.url)('city-timezones');
const SHORT = { 'United States of America': 'USA', 'United Kingdom': 'UK', 'United Arab Emirates': 'UAE' };

const valid = (tz) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const zones = [];
const zi = new Map();
const seen = new Set();
const rows = [];
for (const c of [...cityMapping].sort((a, b) => (b.pop || 0) - (a.pop || 0))) {
  if (!c.timezone || !valid(c.timezone)) continue;
  const name = (c.city || c.city_ascii || '').trim();
  if (!name) continue;
  const country = SHORT[c.country] ?? c.country ?? '';
  const region = c.province && c.province !== name ? c.province : '';
  const key = `${name}|${region}|${country}`.toLowerCase();
  if (seen.has(key)) continue;
  seen.add(key);
  if (!zi.has(c.timezone)) {
    zi.set(c.timezone, zones.length);
    zones.push(c.timezone);
  }
  rows.push([name, region, country, zi.get(c.timezone), Math.round(c.pop || 0)]);
}
writeFileSync('src/data/world-cities.json', JSON.stringify({ z: zones, c: rows }));
console.log(`${rows.length} cities, ${zones.length} zones`);
