import { useState } from 'react';
import type { AppData, Settings } from '../lib/types';
import { deviceZone } from '../lib/time';
import { CITIES } from '../data/cities';
import { CitySearch } from './CitySearch';
import { Sheet } from './Sheet';

export type Shared =
  /** First visit: the shared board became this device's board as-is. */
  | { kind: 'adopted'; from: string; sender: Settings }
  /** This device already has its own board: show the shared one without saving. */
  | { kind: 'preview'; from: string; data: AppData; sender: Settings | null };

interface Props {
  shared: Shared;
  settings: Settings;
  actions: {
    back: () => void;
    add: () => void;
    replace: () => void;
    makeMine: (home: { homeCity: string; homeZone: string }, myName: string) => void;
    dismiss: () => void;
  };
}

export function SharedBanner({ shared, settings, actions }: Props) {
  const [setup, setSetup] = useState(false);
  const who = shared.from || 'Someone';

  if (shared.kind === 'preview') {
    return (
      <div className="shared-banner">
        <span>
          <strong>Viewing {shared.from ? `${shared.from}’s` : 'a shared'} board.</strong>{' '}
          <span className="muted">Your own board is safe until you choose.</span>
        </span>
        <span className="btn-row">
          <button className="btn small ghost" onClick={actions.back}>Back to mine</button>
          <button className="btn small primary" onClick={actions.add}>Add to mine</button>
          <button
            className="btn small ghost"
            onClick={() => confirm('Replace your whole board with this one?') && actions.replace()}
          >
            Replace mine
          </button>
        </span>
      </div>
    );
  }

  return (
    <>
      <div className="shared-banner">
        <span>
          <strong>{who} shared this.</strong>{' '}
          <span className="muted">Times are compared with {settings.homeCity}.</span>
        </span>
        <span className="btn-row">
          <button className="btn small primary" onClick={() => setSetup(true)}>Use my city</button>
          <button className="icon-btn" onClick={actions.dismiss} aria-label="Dismiss">✕</button>
        </span>
      </div>
      {setup && (
        <MakeMine
          from={who}
          senderCity={shared.sender.homeCity}
          use24h={settings.use24h}
          onDone={actions.makeMine}
          onClose={() => setSetup(false)}
        />
      )}
    </>
  );
}

function MakeMine({
  from,
  senderCity,
  use24h,
  onDone,
  onClose,
}: {
  from: string;
  senderCity: string;
  use24h: boolean;
  onDone: (home: { homeCity: string; homeZone: string }, myName: string) => void;
  onClose: () => void;
}) {
  const tz = deviceZone();
  const [home, setHome] = useState({
    homeCity: CITIES.find((c) => c.timeZone === tz)?.name ?? tz.split('/').pop()!.replace(/_/g, ' '),
    homeZone: tz,
  });
  const [name, setName] = useState('');

  return (
    <Sheet
      title="Make this board yours"
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={() => onDone(home, name.trim())}>Done</button>
        </>
      }
    >
      <p className="muted">
        Times will be compared with your city instead, and {from === 'Someone' ? 'their' : `${from}’s`} city ({senderCity}) gets its own card.
      </p>
      <div className="field">
        <span className="field-label">Where are you? <span className="muted">(guessed from this device)</span></span>
        <CitySearch
          city={home.homeCity}
          timeZone={home.homeZone}
          use24h={use24h}
          onPick={(c) => setHome({ homeCity: c.name, homeZone: c.timeZone })}
        />
      </div>
      <label>
        Your name <span className="muted">(optional, shown when you share)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={40} />
      </label>
    </Sheet>
  );
}
