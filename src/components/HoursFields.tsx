import type { Hours } from '../lib/types';

interface Props {
  hours: Hours;
  onChange: (h: Hours) => void;
  who: 'you' | 'there';
}

export function HoursFields({ hours, onChange, who }: Props) {
  const set = (k: keyof Hours, v: string | boolean) => onChange({ ...hours, [k]: v });
  return (
    <fieldset className="hours">
      <legend>{who === 'you' ? 'Your usual hours' : 'Usual hours there'} <span className="muted">(local time)</span></legend>
      <div className="row2">
        <label>
          Awake from
          <input type="time" value={hours.awakeStart} onChange={(e) => set('awakeStart', e.target.value)} />
        </label>
        <label>
          Bed at
          <input type="time" value={hours.awakeEnd} onChange={(e) => set('awakeEnd', e.target.value)} />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={hours.works} onChange={(e) => set('works', e.target.checked)} />
        {who === 'you' ? 'I work weekdays' : 'Most of them work weekdays'}
      </label>
      {hours.works && (
        <div className="row2">
          <label>
            Work starts
            <input type="time" value={hours.workStart} onChange={(e) => set('workStart', e.target.value)} />
          </label>
          <label>
            Work ends
            <input type="time" value={hours.workEnd} onChange={(e) => set('workEnd', e.target.value)} />
          </label>
        </div>
      )}
    </fieldset>
  );
}
