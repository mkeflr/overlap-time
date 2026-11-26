import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppData, Place, Settings } from './lib/types';
import {
  DEFAULT_HOURS,
  DEFAULT_ICONS,
  DEFAULT_SETTINGS,
  findSamePlace,
  load,
  mergePlaces,
  newId,
  normalizeData,
  PALETTE,
  save,
} from './lib/storage';
import { decodeHash, encodeState, hasStateInHash, sameBoard, senderPlace } from './lib/share';
import { currentHomeHour, floorToHomeHour } from './lib/hours';
import { DAY, deviceZone, formatDate, formatTime } from './lib/time';
import { CITIES } from './data/cities';
import { HomeClock } from './components/HomeClock';
import { PlaceCard } from './components/PlaceCard';
import { HourStrip } from './components/HourStrip';
import { CallFinder } from './components/CallFinder';
import { PlaceEditor } from './components/PlaceEditor';
import { SettingsSheet } from './components/SettingsSheet';
import { SharedBanner, type Shared } from './components/SharedBanner';
import { DstNotices } from './components/DstNotices';

const MAX_AHEAD = 7 * DAY;

function cityForZone(tz: string): string {
  return CITIES.find((c) => c.timeZone === tz)?.name ?? tz.split('/').pop()!.replace(/_/g, ' ');
}

/** Fresh settings for this device: Canberra by default, or the device's own zone for someone opening a link. */
function deviceSettings(useDeviceZone: boolean): Settings {
  const s: Settings = { ...DEFAULT_SETTINGS, myHours: { ...DEFAULT_HOURS } };
  if (useDeviceZone) {
    s.homeZone = deviceZone();
    s.homeCity = cityForZone(s.homeZone);
  }
  return s;
}

type Editing = { place: Place; isNew: boolean } | null;

export default function App() {
  const [stored] = useState(load);
  const [data, setData] = useState<AppData>(() => stored ?? { version: 2, settings: deviceSettings(false), places: [] });
  const [ready, setReady] = useState(() => !hasStateInHash(location.hash));
  const [shared, setShared] = useState<Shared | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [pinned, setPinned] = useState<number | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // While previewing someone else's board, show (and edit) that instead of ours.
  const preview = shared?.kind === 'preview' ? shared : null;
  const board = preview ? preview.data : data;
  const { settings, places } = board;
  const instant = pinned ?? now;

  const setBoard = useCallback(
    (fn: (d: AppData) => AppData) => {
      if (preview) setShared({ ...preview, data: fn(preview.data) });
      else setData(fn);
    },
    [preview],
  );

  // ----- Open a board from the URL -----
  useEffect(() => {
    if (ready) return;
    decodeHash(location.hash).then((state) => {
      if (state) {
        const incoming: AppData = state.legacy
          ? { ...state.data, settings: stored?.settings ?? deviceSettings(true) }
          : state.data;
        const pin = state.pinned !== null && state.pinned > Date.now() ? state.pinned : null;
        if (stored && sameBoard(stored, incoming)) {
          // Our own link (e.g. on another device or a refresh): nothing to do.
        } else if (!stored) {
          setData(incoming); // first visit: the shared board simply becomes this device's board
          if (!state.legacy) setShared({ kind: 'adopted', from: state.from, sender: state.data.settings });
        } else {
          setShared({ kind: 'preview', from: state.from, data: incoming, sender: state.legacy ? null : state.data.settings });
        }
        setPinned(pin);
      }
      setReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) save(data);
  }, [data, ready]);

  // ----- Keep the URL in sync with what's on screen -----
  const lastWritten = useRef(location.hash);
  useEffect(() => {
    // A different link pasted into an already-open tab only changes the hash (no reload): reopen properly.
    const onHash = () => {
      if (location.hash !== lastWritten.current) location.reload();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      encodeState(board, pinned).then((frag) => {
        lastWritten.current = '#' + frag;
        if (location.hash !== lastWritten.current) history.replaceState(null, '', lastWritten.current);
      });
    }, 300);
    return () => clearTimeout(t);
  }, [board, pinned, ready]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  // A selected hour that has arrived is just "now".
  useEffect(() => {
    if (pinned !== null && pinned <= currentHomeHour(now, settings.homeZone)) setPinned(null);
  }, [now, pinned, settings.homeZone]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  /** Select an hour: snapped to the home-clock hour, never in the past, at most a week ahead. */
  const jumpTo = useCallback(
    (t: number | null) => {
      if (t === null) return setPinned(null);
      const hour = floorToHomeHour(Math.min(t, now + MAX_AHEAD), settings.homeZone);
      setPinned(hour <= currentHomeHour(now, settings.homeZone) ? null : hour);
    },
    [now, settings.homeZone],
  );

  // ----- Board edits -----
  const savePlace = (p: Place, isNew: boolean) => {
    setBoard((d) => ({
      ...d,
      places: isNew ? mergePlaces(d.places, [p]) : d.places.map((x) => (x.id === p.id ? p : x)),
    }));
    setEditing(null);
  };

  const deletePlace = (id: string) => {
    setBoard((d) => ({ ...d, places: d.places.filter((p) => p.id !== id) }));
    setEditing(null);
  };

  const addNew = () => {
    const i = places.length;
    setEditing({
      isNew: true,
      place: {
        id: newId(),
        city: '',
        country: '',
        timeZone: '',
        emoji: DEFAULT_ICONS[i % DEFAULT_ICONS.length],
        color: PALETTE[i % PALETTE.length],
        label: '',
        people: [],
        ...DEFAULT_HOURS,
      },
    });
  };

  // ----- Shared-board choices -----
  const withSender = (incoming: Place[], sender: Settings | null) => {
    const sp = sender ? senderPlace(sender) : null;
    return sp ? mergePlaces([sp], incoming) : incoming;
  };

  const onShared = {
    back: () => {
      setShared(null);
      setPinned(null);
    },
    add: () => {
      if (!preview) return;
      setData((d) => ({ ...d, places: mergePlaces(d.places, withSender(preview.data.places, preview.sender).map((p) => ({ ...p, id: newId() }))) }));
      setShared(null);
      setToast(`Added ${preview.from || 'their'} cities to your board`);
    },
    replace: () => {
      if (!preview) return;
      setData(preview.data);
      setShared(null);
    },
    makeMine: (home: { homeCity: string; homeZone: string }, myName: string) => {
      if (shared?.kind !== 'adopted') return;
      const sender = shared.sender;
      setData((d) => ({
        ...d,
        settings: { ...d.settings, ...home, myName, myHours: { ...DEFAULT_HOURS } },
        places: withSender(d.places, sender),
      }));
      setShared(null);
    },
    dismiss: () => setShared(null),
  };

  // ----- Sharing: the URL already holds everything -----
  const share = async () => {
    const frag = await encodeState(board, pinned);
    const url = `${location.href.split('#')[0]}#${frag}`;
    const text = pinned
      ? `How about ${formatDate(pinned, settings.homeZone, { month: undefined, day: undefined })} ${formatTime(pinned, settings.homeZone, settings.use24h)} my time (${settings.homeCity})?`
      : `${settings.myName ? settings.myName + '’s' : 'My'} cities on Overlap`;
    const touch = matchMedia('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Overlap', text, url });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(pinned ? `${text}\n${url}` : url);
      setToast('Link copied — it includes your cities and names.');
    } catch {
      prompt('Copy this link:', url);
    }
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `overlap-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (f: File) => {
    try {
      const restored = normalizeData(JSON.parse(await f.text()));
      if (!restored) throw new Error('bad file');
      if (!confirm(`Replace your board with ${restored.places.length} cities from this backup?`)) return;
      setData(restored);
      setShared(null);
      setShowSettings(false);
    } catch {
      alert('That file doesn’t look like an Overlap backup.');
    }
  };

  if (!ready) return null;

  const peopleCount = places.reduce((n, p) => n + p.people.length, 0);

  return (
    <div className="app">
      <HomeClock
        settings={settings}
        instant={instant}
        scrubbed={pinned !== null}
        onOpenSettings={() => setShowSettings(true)}
        onShare={share}
      />

      <main>
        <HourStrip now={now} pinned={pinned} settings={settings} places={places} onPick={jumpTo} />

        {shared && <SharedBanner shared={shared} settings={settings} actions={onShared} />}

        <DstNotices settings={settings} places={places} now={now} />

        {places.length === 0 ? (
          <section className="empty">
            <div className="empty-art" aria-hidden>🌏</div>
            <h2>Add the cities where your people are</h2>
            <p className="muted">
              One card per city, with everyone who lives there. You’ll see each city’s time, whether people are likely awake, and the
              hours that overlap with yours.
            </p>
            <button className="btn primary big" onClick={addNew}>+ Add a city</button>
            <p className="muted small">
              Your home is set to <button className="link" onClick={() => setShowSettings(true)}>{settings.homeCity}</button>.
            </p>
          </section>
        ) : (
          <>
            <section className="cards">
              {places.map((p) => (
                <PlaceCard
                  key={p.id}
                  place={p}
                  instant={instant}
                  homeZone={settings.homeZone}
                  use24h={settings.use24h}
                  onEdit={() => setEditing({ place: p, isNew: false })}
                />
              ))}
              <button className="card add-card" onClick={addNew}>
                <span className="add-plus">+</span>
                <span>Add a city</span>
              </button>
            </section>

            <CallFinder settings={settings} places={places} now={now} instant={instant} onJump={jumpTo} />
          </>
        )}
      </main>

      <footer className="foot muted small">
        {places.length > 0 && (
          <>
            {places.length} {places.length === 1 ? 'city' : 'cities'}
            {peopleCount > 0 && ` · ${peopleCount} ${peopleCount === 1 ? 'person' : 'people'}`} ·{' '}
          </>
        )}
        {preview ? 'Previewing — not saved' : 'Saved on this device'} · <button className="link" onClick={share}>Share this board</button>
      </footer>

      {toast && <div className="toast" role="status">{toast}</div>}

      {editing && (
        <PlaceEditor
          place={editing.place}
          isNew={editing.isNew}
          use24h={settings.use24h}
          findExisting={(p) => findSamePlace(places, p)}
          onSave={(p) => savePlace(p, editing.isNew)}
          onDelete={deletePlace}
          onClose={() => setEditing(null)}
        />
      )}
      {showSettings && (
        <SettingsSheet
          settings={settings}
          onSave={(s) => {
            setBoard((d) => ({ ...d, settings: s }));
            setShowSettings(false);
          }}
          onClose={() => setShowSettings(false)}
          onExport={exportBackup}
          onImportFile={importFile}
        />
      )}
    </div>
  );
}
