import { useState } from 'react';
import { EMOJI_GROUPS, firstGrapheme } from '../lib/storage';

interface Props {
  value: string;
  onChange: (emoji: string) => void;
}

export function EmojiPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(0);
  const [custom, setCustom] = useState('');

  return (
    <div className="emoji-picker">
      <div className="emoji-current">
        <span className="emoji-big" aria-label={`Current icon ${value}`}>{value}</span>
        <button type="button" className="btn small" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Done' : 'Choose icon'}
        </button>
      </div>

      {open && (
        <>
          <div className="emoji-tabs" role="tablist">
            {EMOJI_GROUPS.map((g, i) => (
              <button
                key={g.name}
                type="button"
                role="tab"
                aria-selected={i === group}
                className={'emoji-tab' + (i === group ? ' on' : '')}
                onClick={() => setGroup(i)}
              >
                {g.emojis[0]} <span>{g.name}</span>
              </button>
            ))}
          </div>
          <div className="emoji-grid" role="tabpanel">
            {EMOJI_GROUPS[group].emojis.map((e) => (
              <button
                key={e}
                type="button"
                className={'emoji-opt' + (value === e ? ' on' : '')}
                onClick={() => onChange(e)}
                aria-label={`Icon ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
          <label className="emoji-custom">
            <span className="muted small">Or type / paste any emoji</span>
            <input
              value={custom}
              placeholder="😀"
              onChange={(e) => {
                const g = firstGrapheme(e.target.value);
                setCustom(g);
                if (g) onChange(g);
              }}
              aria-label="Type or paste any emoji"
              inputMode="text"
            />
          </label>
        </>
      )}
    </div>
  );
}
