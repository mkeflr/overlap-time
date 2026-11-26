import { useMemo } from 'react';
import type { Place, Settings } from '../lib/types';
import { formatDate, formatGap, HOUR, nextTransition, offsetMinutes } from '../lib/time';

interface Props {
  settings: Settings;
  places: Place[];
  now: number;
}

export function DstNotices({ settings, places, now }: Props) {
  const hourKey = Math.floor(now / HOUR);
  const notices = useMemo(() => {
    const t0 = hourKey * HOUR;
    const out: { key: string; text: string }[] = [];
    const home = settings.homeZone;
    const homeT = nextTransition(t0, home);
    if (homeT) {
      out.push({
        key: 'home',
        text: `Your clocks go ${homeT.after > homeT.before ? 'forward' : 'back'} on ${formatDate(homeT.at, home)}. Gaps to everyone shift by ${Math.abs(homeT.after - homeT.before) / 60}h.`,
      });
    }
    const seen = new Set<string>();
    for (const p of places) {
      if (p.timeZone === home) continue;
      const t = nextTransition(t0, p.timeZone);
      if (!t) continue;
      const gapBefore = offsetMinutes(t.at - 1, p.timeZone) - offsetMinutes(t.at - 1, home);
      const gapAfter = offsetMinutes(t.at, p.timeZone) - offsetMinutes(t.at, home);
      const key = p.timeZone + t.at;
      const names = places.filter((q) => q.timeZone === p.timeZone).map((q) => q.city);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        key,
        text: `${names.join(' & ')}: clocks go ${t.after > t.before ? 'forward' : 'back'} on ${formatDate(t.at, p.timeZone)} — the gap becomes ${formatGap(gapAfter)} (now ${formatGap(gapBefore)}).`,
      });
    }
    return out;
  }, [hourKey, settings.homeZone, places]);

  if (!notices.length) return null;
  return (
    <div className="notices">
      {notices.map((n) => (
        <div key={n.key} className="notice">
          <span aria-hidden>🕰️</span> {n.text}
        </div>
      ))}
    </div>
  );
}
