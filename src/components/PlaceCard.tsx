import type { CSSProperties } from 'react';
import type { Place } from '../lib/types';
import { dayDiff, dayLabel, formatDate, formatGap, formatTime, minuteOfDay, offsetMinutes } from '../lib/time';
import { statusAt, STATUS_LABEL } from '../lib/overlap';
import { isDaytime, skyGradient } from '../lib/sky';

interface Props {
  place: Place;
  instant: number;
  homeZone: string;
  use24h: boolean;
  onEdit: () => void;
}

const SHOWN = 4;

export function PlaceCard({ place, instant, homeZone, use24h, onEdit }: Props) {
  const hour = minuteOfDay(instant, place.timeZone) / 60;
  const diff = dayDiff(instant, place.timeZone, homeZone);
  const gap = offsetMinutes(instant, place.timeZone) - offsetMinutes(instant, homeZone);
  const status = statusAt(instant, place.timeZone, place);
  const day = isDaytime(hour);
  const names = place.people;
  const extra = names.length - SHOWN;

  return (
    <button
      className="card"
      style={{ background: skyGradient(hour) }}
      onClick={onEdit}
      aria-label={`${place.city}${names.length ? ` — ${names.join(', ')}` : ''}. Edit`}
    >
      <div className={'celestial ' + (day ? 'sun' : 'moon')} style={celestialPos(hour)} aria-hidden />
      <div className="card-top">
        <span className="avatar" style={{ boxShadow: `0 0 0 3px ${place.color}` }}>{place.emoji}</span>
        <span className="card-who">
          <span className="card-name">{place.city}</span>
          <span className="card-city">{place.label || place.country || place.timeZone.split('/')[0].replace(/_/g, ' ')}</span>
        </span>
        <span className="gap">{formatGap(gap)}</span>
      </div>
      {names.length > 0 && (
        <div className="names" aria-hidden>
          {names.slice(0, extra === 1 ? SHOWN + 1 : SHOWN).map((n) => (
            <span key={n} className="name-chip">{n}</span>
          ))}
          {extra > 1 && <span className="name-chip more">+{extra}</span>}
        </div>
      )}
      <div className="card-time tnum">{formatTime(instant, place.timeZone, use24h)}</div>
      <div className="card-bottom">
        <span className={'day-tag' + (diff !== 0 ? ' shifted' : '')}>
          {dayLabel(diff)} · {formatDate(instant, place.timeZone)}
        </span>
        <span className={'status s-' + status}>{STATUS_LABEL[status]}</span>
      </div>
    </button>
  );
}

/** Sun arcs across the right of the card by day; moon by night — clear of the time digits. */
function celestialPos(hour: number): CSSProperties {
  const day = isDaytime(hour);
  const t = day ? (hour - 6.25) / (19.5 - 6.25) : ((hour - 19.5 + 24) % 24) / (24 - 19.5 + 6.25);
  const x = 66 + t * 26;
  const y = 66 - Math.sin(t * Math.PI) * 30;
  return { left: `${x}%`, top: `${y}%` };
}
