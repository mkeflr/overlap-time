import { useCallback, useEffect, useState } from 'react';
import type { AppData, Place, Settings } from './lib/types';
import {
  DEFAULT_HOURS,
  DEFAULT_SETTINGS,
  DEFAULT_ICONS,
  findSamePlace,
  load,
  mergePlaces,
  newId,
  normalizeData,
  PALETTE,
  save,
} from './lib/storage';
import { readShareFromHash, type SharePayload } from './lib/share';
import { DAY, deviceZone, MINUTE } from './lib/time';
import { CITIES } from './data/cities';
import { HomeClock } from './components/HomeClock';
import { PlaceCard } from './components/PlaceCard';
import { Scrubber } from './components/Scrubber';
import { CallFinder } from './components/CallFinder';
import { PlaceEditor } from './components/PlaceEditor';
import { SettingsSheet } from './components/SettingsSheet';
import { ShareDialog } from './components/ShareDialog';
import { ImportDialog } from './components/ImportDialog';
import { DstNotices } from './components/DstNotices';

const SNAP = 15 * MINUTE;
const MAX_JUMP = 7 * DAY;

function cityForZone(tz: string): string {
  return CITIES.find((c) => c.timeZone === tz)?.name ?? tz.split('/').pop()!.replace(/_/g, ' ');
}

function initialState(): { data: AppData; firstRun: boolean; incoming: SharePayload | null } {
  const stored = load();
  const incoming = readShareFromHash();
  if (stored) return { data: stored, firstRun: false, incoming };
  const settings: Settings = { ...DEFAULT_SETTINGS, myHours: { ...DEFAULT_HOURS } };
  // Someone opening a shared link is probably not in Canberra: start from their device's zone.
  if (incoming) {
    const tz = deviceZone();
    settings.homeZone = tz;
    settings.homeCity = cityForZone(tz);
  }
  return { data: { version: 2, settings, places: [] }, firstRun: true, incoming };
}

type Editing = { place: Place; isNew: boolean } | null;

export default function App() {
  const [init] = useState(initialState);
  const [data, setData] = useState<AppData>(init.data);
  const [incoming, setIncoming] = useState<SharePayload | null>(init.incoming);
  const [now, setNow] = useState(() => Date.now());
  const [pinned, setPinned] = useState<number | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const { settings, places } = data;
  const instant = pinned ?? now;

  useEffect(() => save(data), [data]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
  }, [settings.theme]);

  const clearHash = () => history.replaceState(null, '', location.pathname + location.search);

  const jumpTo = useCallback(
    (t: number) => {
      const clamped = Math.max(now - MAX_JUMP, Math.min(now + MAX_JUMP, t));
      const snapped = Math.round(clamped / SNAP) * SNAP;
      setPinned(Math.abs(snapped - now) < SNAP / 2 ? null : snapped);
    },
    [now],
  );

  const offsetMin = pinned === null ? 0 : Math.round((pinned - now) / MINUTE);

  const setSettings = (s: Settings) => setData((d) => ({ ...d, settings: s }));

  const savePlace = (p: Place, isNew: boolean) => {
    setData((d) => {
      if (isNew) return { ...d, places: mergePlaces(d.places, [p]) }; // same city → names join that card
      return { ...d, places: d.places.map((x) => (x.id === p.id ? p : x)) };
    });
    setEditing(null);
  };

  const deletePlace = (id: string) => {
    setData((d) => ({ ...d, places: d.places.filter((p) => p.id !== id) }));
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
      setShowSettings(false);
    } catch {
      alert('That file doesn’t look like an Overlap backup.');
    }
  };

  const doImport = (newPlaces: Place[], home: { homeCity: string; homeZone: string }) => {
    setData((d) => ({
      ...d,
      settings: { ...d.settings, ...home },
      places: mergePlaces(d.places, newPlaces.map((p) => ({ ...p, id: newId() }))),
    }));
    setIncoming(null);
    clearHash();
  };

  const peopleCount = places.reduce((n, p) => n + p.people.length, 0);

  return (
    <div className="app">
      <HomeClock
        settings={settings}
        instant={instant}
        scrubbed={pinned !== null}
        onOpenSettings={() => setShowSettings(true)}
        onShare={() => setShowShare(true)}
      />

      <main>
        <Scrubber offsetMin={offsetMin} onChange={(m) => (m === 0 ? setPinned(null) : jumpTo(now + m * MINUTE))} />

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

            <CallFinder settings={settings} places={places} instant={instant} onJump={jumpTo} />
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
        Saved on this device only · <button className="link" onClick={() => setShowShare(true)}>Share your board</button>
      </footer>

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
            setSettings(s);
            setShowSettings(false);
          }}
          onClose={() => setShowSettings(false)}
          onExport={exportBackup}
          onImportFile={importFile}
        />
      )}
      {showShare && <ShareDialog settings={settings} places={places} onClose={() => setShowShare(false)} />}
      {incoming && (
        <ImportDialog
          payload={incoming}
          settings={settings}
          existing={places}
          isFirstRun={init.firstRun}
          onImport={doImport}
          onClose={() => {
            setIncoming(null);
            clearHash();
          }}
        />
      )}
    </div>
  );
}
