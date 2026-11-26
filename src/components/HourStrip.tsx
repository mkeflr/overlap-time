import { Fragment, useEffect, useMemo, useRef } from 'react';
import type { Place, Settings } from '../lib/types';
import { awakeShare, currentHomeHour, upcomingHours } from '../lib/hours';
import { formatDate, formatTime } from '../lib/time';

interface Props {
  now: number;
  pinned: number | null;
  settings: Settings;
  places: Place[];
  onPick: (at: number | null) => void;
}

export function HourStrip({ now, pinned, settings, places, onPick }: Props) {
  const { homeZone, use24h } = settings;
  const hourKey = currentHomeHour(now, homeZone);
  const placesKey = JSON.stringify(places.map((p) => [p.timeZone, p.awakeStart, p.awakeEnd]));
  const rowRef = useRef<HTMLDivElement>(null);

  const slots = useMemo(() => {
    const participants = [
      { timeZone: homeZone, hours: settings.myHours },
      ...places.map((p) => ({ timeZone: p.timeZone, hours: p })),
    ];
    return upcomingHours(hourKey, homeZone, use24h).map((s) => ({ ...s, ...awakeShare(s.at, participants) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hourKey, homeZone, use24h, settings.myHours, placesKey]);

  const lastAt = slots[slots.length - 1]?.at ?? 0;
  const beyond = pinned !== null && pinned > lastAt;

  // Keep the selected hour in view.
  useEffect(() => {
    const el = rowRef.current?.querySelector<HTMLElement>('.hour.on');
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [pinned]);

  const scrollBy = (dir: number) => rowRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' });

  return (
    <section className="hour-strip" aria-label="Pick an hour">
      <div className="strip-head">
        <span className="strip-title">
          {pinned === null ? 'Plan a call' : `${formatDate(pinned, homeZone)} · ${formatTime(pinned, homeZone, use24h)}`}
        </span>
        <span className="muted small strip-hint">
          {places.length > 0 ? 'Bright = everyone’s awake' : 'Tap an hour to see it everywhere'}
        </span>
        <span className="strip-arrows">
          <button className="icon-btn" onClick={() => scrollBy(-1)} aria-label="Earlier hours">‹</button>
          <button className="icon-btn" onClick={() => scrollBy(1)} aria-label="Later hours">›</button>
        </span>
      </div>
      <div className="hour-row" ref={rowRef}>
        <button className={'hour now' + (pinned === null ? ' on' : '')} onClick={() => onPick(null)} aria-pressed={pinned === null}>
          <span className="hour-label">Now</span>
          <span className="hour-bar" />
        </button>
        {slots.map((s) => {
          const frac = s.total ? s.awake / s.total : 0;
          const all = s.total > 1 && s.awake === s.total;
          const on = pinned === s.at;
          return (
            <Fragment key={s.at}>
              {s.dayLabel && <span className="day-mark">{s.dayLabel}</span>}
              <button
                className={'hour' + (on ? ' on' : '') + (all ? ' all' : '')}
                onClick={() => onPick(on ? null : s.at)}
                aria-pressed={on}
                aria-label={`${formatTime(s.at, homeZone, use24h)}, ${s.awake} of ${s.total} awake`}
                title={`${formatTime(s.at, homeZone, use24h)} · ${s.awake} of ${s.total} awake`}
              >
                <span className="hour-label">{s.label}</span>
                <span className="hour-bar">
                  <i style={{ width: `${Math.round(frac * 100)}%` }} />
                </span>
              </button>
            </Fragment>
          );
        })}
        {beyond && (
          <button className="hour on far" onClick={() => onPick(null)} aria-label="Clear selected time">
            <span className="hour-label">
              {formatDate(pinned!, homeZone, { month: undefined, day: undefined })} {formatTime(pinned!, homeZone, use24h)} ×
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
