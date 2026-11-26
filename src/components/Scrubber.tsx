
interface Props {
  offsetMin: number;
  onChange: (min: number) => void;
}

const RANGE = 48 * 60;

function relative(min: number): string {
  if (min === 0) return 'Now';
  const a = Math.abs(min);
  const d = Math.floor(a / 1440);
  const h = Math.floor((a % 1440) / 60);
  const m = a % 60;
  const parts = [d && `${d}d`, h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ');
  return `${parts} ${min > 0 ? 'from now' : 'ago'}`;
}

export function Scrubber({ offsetMin, onChange }: Props) {
  const value = Math.max(-RANGE, Math.min(RANGE, offsetMin));
  return (
    <section className="scrubber" aria-label="Time travel">
      <div className="scrub-head">
        <span className="scrub-title">Slide to plan a time</span>
        <span className="scrub-label tnum">{relative(offsetMin)}</span>
        {offsetMin !== 0 && (
          <button className="btn small" onClick={() => onChange(0)}>Back to now</button>
        )}
      </div>
      <input
        type="range"
        min={-RANGE}
        max={RANGE}
        step={15}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        aria-label="Hours from now"
        style={{ ['--pct' as string]: `${((value + RANGE) / (2 * RANGE)) * 100}%` }}
      />
      <div className="scrub-ticks" aria-hidden>
        <span>−2 days</span>
        <span>−1 day</span>
        <span>now</span>
        <span>+1 day</span>
        <span>+2 days</span>
      </div>
    </section>
  );
}
