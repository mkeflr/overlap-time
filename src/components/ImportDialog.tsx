import { useState } from 'react';
import type { Place, Settings } from '../lib/types';
import type { SharePayload } from '../lib/share';
import { findSamePlace } from '../lib/storage';
import { CitySearch } from './CitySearch';
import { Sheet } from './Sheet';

interface Props {
  payload: SharePayload;
  settings: Settings;
  existing: Place[];
  isFirstRun: boolean;
  onImport: (places: Place[], home: { homeCity: string; homeZone: string }) => void;
  onClose: () => void;
}

export function ImportDialog({ payload, settings, existing, isFirstRun, onImport, onClose }: Props) {
  const [picked, setPicked] = useState<Set<number>>(() => new Set(payload.places.map((_, i) => i)));
  const [home, setHome] = useState({ homeCity: settings.homeCity, homeZone: settings.homeZone });

  const toggle = (i: number) => {
    const n = new Set(picked);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setPicked(n);
  };

  return (
    <Sheet
      title={payload.from ? `${payload.from} shared their cities` : 'Someone shared their cities'}
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>Not now</button>
          <button
            className="btn primary"
            disabled={picked.size === 0}
            onClick={() => onImport(payload.places.filter((_, i) => picked.has(i)), home)}
          >
            Add {picked.size} {picked.size === 1 ? 'city' : 'cities'}
          </button>
        </>
      }
    >
      <div className="field">
        <span className="field-label">
          First, where are you? {isFirstRun && <span className="muted">(we guessed from your device)</span>}
        </span>
        <CitySearch
          city={home.homeCity}
          timeZone={home.homeZone}
          use24h={settings.use24h}
          onPick={(c) => setHome({ homeCity: c.name, homeZone: c.timeZone })}
        />
      </div>
      <div className="field">
        <span className="field-label">Which cities do you want? <span className="muted">(you can skip your own)</span></span>
        <ul className="pick-list">
          {payload.places.map((p, i) => {
            const same = findSamePlace(existing, p);
            return (
              <li key={i}>
                <label className="check top">
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <span>
                    <span>{p.emoji}</span> {p.city}
                    {p.people.length > 0 && <span className="muted"> · {p.people.join(', ')}</span>}
                    {same && <span className="muted small"> (names will be added to your {same.city} card)</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}
