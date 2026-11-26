import { useState } from 'react';
import type { Settings } from '../lib/types';
import { CitySearch } from './CitySearch';
import { HoursFields } from './HoursFields';
import { Sheet } from './Sheet';

interface Props {
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
  onExport: () => void;
  onImportFile: (f: File) => void;
}

export function SettingsSheet({ settings, onSave, onClose, onExport, onImportFile }: Props) {
  const [s, setS] = useState<Settings>(settings);

  return (
    <Sheet
      title="You"
      onClose={onClose}
      footer={
        <>
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={() => onSave(s)}>Save</button>
        </>
      }
    >
      <label>
        Your name <span className="muted">(shown to people you share with)</span>
        <input value={s.myName} onChange={(e) => setS({ ...s, myName: e.target.value })} placeholder="Your name" maxLength={40} />
      </label>

      <div className="field">
        <span className="field-label">Home city — everything is compared to this</span>
        <CitySearch
          city={s.homeCity}
          timeZone={s.homeZone}
          use24h={s.use24h}
          onPick={(c) => setS({ ...s, homeCity: c.name, homeZone: c.timeZone })}
        />
      </div>

      <HoursFields hours={s.myHours} onChange={(myHours) => setS({ ...s, myHours })} who="you" />

      <div className="row2">
        <label>
          Clock
          <select value={s.use24h ? '24' : '12'} onChange={(e) => setS({ ...s, use24h: e.target.value === '24' })}>
            <option value="12">12-hour (3:30 pm)</option>
            <option value="24">24-hour (15:30)</option>
          </select>
        </label>
        <label>
          Theme
          <select value={s.theme} onChange={(e) => setS({ ...s, theme: e.target.value as Settings['theme'] })}>
            <option value="auto">Match device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>

      <div className="field">
        <span className="field-label">Backup</span>
        <div className="btn-row">
          <button type="button" className="btn ghost" onClick={onExport}>Download backup</button>
          <label className="btn ghost file-btn">
            Restore from file
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => e.target.files?.[0] && onImportFile(e.target.files[0])}
            />
          </label>
        </div>
      </div>
    </Sheet>
  );
}
