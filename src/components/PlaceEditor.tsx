import { useState } from 'react';
import type { Place } from '../lib/types';
import { cleanNames, MAX_NAMES, PALETTE } from '../lib/storage';
import { EmojiPicker } from './EmojiPicker';
import { CitySearch } from './CitySearch';
import { HoursFields } from './HoursFields';
import { Sheet } from './Sheet';

interface Props {
  place: Place;
  isNew: boolean;
  use24h: boolean;
  /** Existing card for the same city, if any (new places get merged into it). */
  findExisting: (p: Place) => Place | undefined;
  onSave: (p: Place) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function PlaceEditor({ place, isNew, use24h, findExisting, onSave, onDelete, onClose }: Props) {
  const [p, setP] = useState<Place>(place);
  const [draft, setDraft] = useState('');
  const existing = isNew && p.timeZone ? findExisting(p) : undefined;

  const addNames = (text: string) => {
    const parts = text.split(/[,\n]/);
    setP((cur) => ({ ...cur, people: cleanNames([...cur.people, ...parts]) }));
    setDraft('');
  };
  const removeName = (n: string) => setP((cur) => ({ ...cur, people: cur.people.filter((x) => x !== n) }));

  const save = () => onSave({ ...p, people: cleanNames([...p.people, ...draft.split(',')]) });
  const valid = !!p.timeZone;

  return (
    <Sheet
      title={isNew ? 'Add a city' : `Edit ${place.city}`}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button className="btn danger" onClick={() => confirm(`Remove ${place.city} from your board?`) && onDelete(place.id)}>
              Remove
            </button>
          )}
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={!valid} onClick={save}>
            {existing ? `Add to ${existing.city}` : isNew ? 'Add' : 'Save'}
          </button>
        </>
      }
    >
      <div className="field">
        <span className="field-label">City</span>
        <CitySearch
          city={p.city}
          timeZone={p.timeZone}
          use24h={use24h}
          autoFocus={isNew}
          onPick={(c) => setP({ ...p, city: c.name, country: c.country, timeZone: c.timeZone })}
        />
        {existing && (
          <p className="note">
            {existing.city} is already on your board, so these names will be added to that card.
          </p>
        )}
      </div>

      <div className="field">
        <span className="field-label">
          Who’s there <span className="muted">({p.people.length}/{MAX_NAMES})</span>
        </span>
        {p.people.length > 0 && (
          <div className="name-edit-list">
            {p.people.map((n) => (
              <span key={n} className="name-pill">
                {n}
                <button type="button" onClick={() => removeName(n)} aria-label={`Remove ${n}`}>×</button>
              </span>
            ))}
          </div>
        )}
        <input
          value={draft}
          placeholder={p.people.length ? 'Add another name…' : 'e.g. Mum, Dad, Sam'}
          maxLength={200}
          onChange={(e) => (e.target.value.includes(',') ? addNames(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (draft.trim()) addNames(draft);
            } else if (e.key === 'Backspace' && !draft && p.people.length) {
              removeName(p.people[p.people.length - 1]);
            }
          }}
          onBlur={() => draft.trim() && addNames(draft)}
          aria-label="Add a name"
          enterKeyHint="done"
        />
        <span className="muted small">Press Enter or type a comma after each name.</span>
      </div>

      {!existing && (
        <>
          <label>
            Label <span className="muted">(optional)</span>
            <input value={p.label} onChange={(e) => setP({ ...p, label: e.target.value })} placeholder="Family, Uni friends, Work…" maxLength={30} />
          </label>

          <div className="field">
            <span className="field-label">Icon & colour</span>
            <EmojiPicker value={p.emoji} onChange={(emoji) => setP((cur) => ({ ...cur, emoji }))} />
            <div className="swatches">
              {PALETTE.map((c) => (
                <button key={c} type="button" className={'swatch' + (p.color === c ? ' on' : '')} style={{ background: c }} onClick={() => setP({ ...p, color: c })} aria-label={`Colour ${c}`} />
              ))}
            </div>
          </div>

          <HoursFields hours={p} onChange={(h) => setP({ ...p, ...h })} who="there" />
        </>
      )}
    </Sheet>
  );
}
