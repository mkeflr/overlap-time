import { useState } from 'react';
import type { Place, Settings } from '../lib/types';
import { buildPayload, shareUrl } from '../lib/share';
import { Sheet } from './Sheet';

interface Props {
  settings: Settings;
  places: Place[];
  onClose: () => void;
}

export function ShareDialog({ settings, places, onClose }: Props) {
  const payload = buildPayload(settings, places);
  const url = shareUrl(payload);
  const [copied, setCopied] = useState(false);
  const canNativeShare = typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('Copy this link:', url);
    }
  };

  const nativeShare = () =>
    navigator
      .share({ title: 'Overlap', text: `${settings.myName || 'I'} shared their cities with you on Overlap`, url })
      .catch(() => {});

  return (
    <Sheet title="Share with family & friends" onClose={onClose}>
      <p>
        Send this link and they’ll see these cities on their own phone or computer. When they open it, they pick
        <strong> their own</strong> home city, so all the times are worked out for them.
      </p>
      {!settings.myName && (
        <p className="note">Tip: add your name in ⚙︎ settings so it shows on your city instead of “Me”.</p>
      )}
      <ul className="share-list">
        {payload.places.map((p) => (
          <li key={p.id}>
            <span>{p.emoji}</span> {p.city}
            {p.people.length > 0 && <span className="muted"> · {p.people.join(', ')}</span>}
          </li>
        ))}
      </ul>
      <p className="muted small">
        The link holds names, cities and usual hours. It isn’t stored on any server, but anyone you send it to can see those details.
      </p>
      <div className="btn-row">
        {canNativeShare && <button className="btn primary" onClick={nativeShare}>Share…</button>}
        <button className={'btn ' + (canNativeShare ? 'ghost' : 'primary')} onClick={copy}>
          {copied ? 'Copied ✓' : 'Copy link'}
        </button>
      </div>
    </Sheet>
  );
}
