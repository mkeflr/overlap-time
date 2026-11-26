import { useEffect, useMemo, useState } from 'react';
import { loadWorldCities, searchCities, worldLoaded, type City } from '../lib/citySearch';
import { formatTime } from '../lib/time';

interface Props {
  city: string;
  timeZone: string;
  use24h: boolean;
  onPick: (c: City) => void;
  autoFocus?: boolean;
  placeholder?: string;
}

export function CitySearch({ city, timeZone, use24h, onPick, autoFocus, placeholder }: Props) {
  const [q, setQ] = useState('');
  const [loaded, setLoaded] = useState(worldLoaded);
  const startLoading = () => {
    if (!loaded) loadWorldCities().then(() => setLoaded(true), () => {});
  };
  useEffect(() => {
    if (autoFocus) startLoading();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const results = useMemo(() => searchCities(q), [q, loaded]);
  const now = Date.now();

  return (
    <div className="city-search">
      {city && timeZone && (
        <div className="city-current">
          <span>📍 {city}</span>
          <span className="muted">{formatTime(now, timeZone, use24h)} · {timeZone.replace(/_/g, ' ')}</span>
        </div>
      )}
      <input
        type="search"
        placeholder={placeholder ?? (city ? 'Change city…' : 'Search any city or town')}
        value={q}
        onFocus={startLoading}
        onChange={(e) => {
          startLoading();
          setQ(e.target.value);
        }}
        autoFocus={autoFocus}
        aria-label="Search for a city"
        autoComplete="off"
      />
      {q.trim() && (
        <ul className="city-results" role="listbox">
          {results.map((c) => (
            <li key={`${c.name}|${c.region ?? ''}|${c.country}|${c.timeZone}`}>
              <button
                type="button"
                onClick={() => {
                  onPick(c);
                  setQ('');
                }}
              >
                <span className="city-result-name">
                  <strong>{c.name}</strong>{' '}
                  <span className="muted">{[c.region, c.country].filter(Boolean).join(', ')}</span>
                </span>
                <span className="muted tnum">{formatTime(now, c.timeZone, use24h)}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="muted small city-none">
              {loaded ? 'No match — try a nearby larger city in the same time zone.' : 'Searching…'}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
