import type { Settings } from '../lib/types';
import { formatDate, formatTime, minuteOfDay } from '../lib/time';
import { skyGradient } from '../lib/sky';

interface Props {
  settings: Settings;
  instant: number;
  scrubbed: boolean;
  onOpenSettings: () => void;
  onShare: () => void;
}

function greeting(hour: number): string {
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

export function HomeClock({ settings, instant, scrubbed, onOpenSettings, onShare }: Props) {
  const hour = minuteOfDay(instant, settings.homeZone) / 60;
  return (
    <header className="home" style={{ background: skyGradient(hour) }}>
      <div className="home-bar">
        <span className="brand"><img src="icon.svg" alt="" width="22" height="22" /> Overlap</span>
        <span className="spacer" />
        <button className="pill-btn" onClick={onShare}>Share</button>
        <button className="pill-btn" onClick={onOpenSettings} aria-label="Settings">⚙︎</button>
      </div>
      <div className="home-main">
        <div className="home-greet">
          {scrubbed ? 'If it were' : `${greeting(Math.floor(hour))}${settings.myName ? `, ${settings.myName}` : ''}`}
        </div>
        <div className="home-time tnum">{formatTime(instant, settings.homeZone, settings.use24h)}</div>
        <button className="home-place" onClick={onOpenSettings}>
          📍 {settings.homeCity} · {formatDate(instant, settings.homeZone, { weekday: 'long' })}
        </button>
      </div>
    </header>
  );
}
