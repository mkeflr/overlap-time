import { Fragment, useMemo, useState } from 'react';
import type { Place, Settings, Status } from '../lib/types';
import { DAY, formatDate, formatTime, MINUTE, startOfLocalDay } from '../lib/time';
import { currentHomeHour } from '../lib/hours';
import { findWindows, SLOT_MINUTES, SLOTS_PER_DAY, slotStatuses, STATUS_LABEL } from '../lib/overlap';

interface Props {
  settings: Settings;
  places: Place[];
  now: number;
  instant: number;
  onJump: (instant: number) => void;
}

interface Row {
  id: string;
  name: string;
  emoji: string;
  color: string;
  timeZone: string;
  statuses: Status[];
}

export function CallFinder({ settings, places, now, instant, onJump }: Props) {
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [freeOnly, setFreeOnly] = useState(false);
  const { homeZone, use24h } = settings;

  const dayStart = startOfLocalDay(instant, homeZone);
  const included = places.filter((p) => !excluded.has(p.id));
  const includedKey = JSON.stringify(included);

  const rows: Row[] = useMemo(() => {
    const me = { id: 'me', name: settings.myName || 'You', emoji: '🏡', color: '#ffb74d', timeZone: homeZone, hours: settings.myHours };
    const all = [me, ...included.map((p) => ({ ...p, name: p.city, hours: p }))];
    const statuses = slotStatuses(dayStart, all.map((p) => ({ timeZone: p.timeZone, hours: p.hours })));
    return all.map((p, i) => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, timeZone: p.timeZone, statuses: statuses[i] }));
  }, [dayStart, homeZone, settings.myHours, settings.myName, includedKey]);

  const windows = useMemo(() => findWindows(rows.map((r) => r.statuses), freeOnly), [rows, freeOnly]);
  const goodSet = useMemo(() => {
    const s = new Set<number>();
    windows.forEach((w) => {
      for (let i = w.startSlot; i < w.endSlot; i++) s.add(i);
    });
    return s;
  }, [windows]);

  const slotTime = (i: number) => dayStart + i * SLOT_MINUTES * MINUTE;
  const hourNow = currentHomeHour(now, homeZone);
  const isPast = (i: number) => slotTime(i) < hourNow; // the past can't be planned
  const isToday = dayStart <= startOfLocalDay(now, homeZone);
  // Suggestions start no earlier than the current hour; windows already over are dropped.
  const firstOpen = Math.max(0, Math.ceil((hourNow - dayStart) / (SLOT_MINUTES * MINUTE)));
  const upcoming = windows
    .map((w) => ({ ...w, startSlot: Math.max(w.startSlot, firstOpen) }))
    .filter((w) => w.endSlot > w.startSlot)
    .sort((a, b) => b.endSlot - b.startSlot - (a.endSlot - a.startSlot) || a.startSlot - b.startSlot);
  const markerPct = ((instant - dayStart) / DAY) * 100;
  const toggle = (id: string) => {
    const next = new Set(excluded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExcluded(next);
  };

  if (places.length === 0) return null;

  return (
    <section className="finder" aria-label="Best time to call">
      <div className="finder-head">
        <h2>Best time to call</h2>
        <div className="day-nav">
          <button className="icon-btn" onClick={() => onJump(instant - DAY)} disabled={isToday} aria-label="Previous day">‹</button>
          <span className="tnum">{formatDate(instant, homeZone)}</span>
          <button className="icon-btn" onClick={() => onJump(instant + DAY)} aria-label="Next day">›</button>
        </div>
      </div>

      <div className="finder-controls">
        <div className="chips">
          {places.map((p) => (
            <button
              key={p.id}
              className={'chip' + (excluded.has(p.id) ? '' : ' on')}
              style={{ ['--c' as string]: p.color }}
              onClick={() => toggle(p.id)}
              aria-pressed={!excluded.has(p.id)}
            >
              {p.emoji} {p.city}
            </button>
          ))}
        </div>
        <label className="check small">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} />
          Avoid work hours
        </label>
      </div>

      <div className="grid-wrap">
        <div className="grid">
          <div className="grid-label" />
          <div className="hour-axis tnum" aria-hidden>
            {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
              <span key={h} className={h % 6 ? 'minor' : ''} style={{ left: `${(h / 24) * 100}%` }}>
                {use24h ? `${h}` : h === 0 ? '12a' : h === 12 ? '12p' : h > 12 ? `${h - 12}p` : `${h}a`}
              </span>
            ))}
          </div>

          {rows.map((r) => (
            <Fragment key={r.id}>
              <div className="grid-label" title={r.name}>
                <span>{r.emoji}</span> <span className="ellip">{r.name}</span>
              </div>
              <div className="bar">
                {r.statuses.map((s, i) => (
                  <button
                    key={i}
                    className={'cell s-' + s + (isPast(i) ? ' past' : '')}
                    disabled={isPast(i)}
                    title={`${r.name}: ${formatTime(slotTime(i), r.timeZone, use24h)} ${formatDate(slotTime(i), r.timeZone, { month: undefined, day: undefined })} · ${STATUS_LABEL[s]}`}
                    onClick={() => onJump(slotTime(i))}
                    tabIndex={-1}
                  />
                ))}
                {markerPct >= 0 && markerPct <= 100 && <div className="marker" style={{ left: `${markerPct}%` }} />}
              </div>
            </Fragment>
          ))}

          <div className="grid-label strong">Everyone</div>
          <div className="bar overlap">
            {Array.from({ length: SLOTS_PER_DAY }, (_, i) => (
              <button
                key={i}
                className={'cell' + (goodSet.has(i) ? ' good' : '') + (isPast(i) ? ' past' : '')}
                disabled={isPast(i)}
                onClick={() => onJump(slotTime(i))}
                tabIndex={-1}
                aria-hidden
              />
            ))}
            {markerPct >= 0 && markerPct <= 100 && <div className="marker" style={{ left: `${markerPct}%` }} />}
          </div>
        </div>
      </div>

      <div className="legend" aria-hidden>
        <span><i className="s-asleep" /> Asleep</span>
        <span><i className="s-working" /> At work</span>
        <span><i className="s-free" /> Free</span>
        <span><i className="good" /> Everyone's up</span>
      </div>

      <div className="windows">
        {upcoming.length === 0 ? (
          <p className="muted">
            No time {windows.length > 0 ? 'left ' : ''}{formatDate(instant, homeZone)} when everyone’s {freeOnly ? 'free' : 'awake'}. Try leaving someone out
            {freeOnly ? ', allowing work hours,' : ''} or checking the weekend.
          </p>
        ) : (
          upcoming.slice(0, 3).map((w) => {
            const start = slotTime(w.startSlot);
            const end = slotTime(w.endSlot);
            const mins = (w.endSlot - w.startSlot) * SLOT_MINUTES;
            return (
              <button key={w.startSlot} className="window" onClick={() => onJump(start)}>
                <div className="window-main tnum">
                  <strong>
                    {formatTime(start, homeZone, use24h)} – {formatTime(end, homeZone, use24h)}
                  </strong>
                  <span className="muted"> your time · {mins >= 60 ? `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ''}` : `${mins}m`}</span>
                </div>
                <div className="window-people">
                  {rows.slice(1).map((r) => (
                    <span key={r.id} className="tnum">
                      {r.name} {formatTime(start, r.timeZone, use24h)} {formatDate(start, r.timeZone, { month: undefined, day: undefined })}
                    </span>
                  ))}
                </div>
              </button>
            );
          })
        )}
      </div>
      {upcoming.length > 0 && <p className="hint muted">Tap a time to see it on everyone’s clocks.</p>}
    </section>
  );
}
