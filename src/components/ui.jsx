import { weekdayMon, daysInMonth } from '../lib/dates.js';

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F7F6F2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export function Chevron({ dir = 'right', color = '#6B6A64' }) {
  const d = dir === 'right' ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6';
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 9999, format = (v) => v, label }) {
  const v = Number(value) || 0;
  return (
    <div className="stepper">
      <button type="button" className="stepBtn" aria-label={`${label}: mai puțin`} onClick={() => onChange(Math.max(min, Math.round((v - step) * 10) / 10))}>−</button>
      <span className="stepVal serifNum" style={{ fontSize: 26 }}>{format(v)}</span>
      <button type="button" className="stepBtn" aria-label={`${label}: mai mult`} onClick={() => onChange(Math.min(max, Math.round((v + step) * 10) / 10))}>+</button>
    </div>
  );
}

export function Dots({ n = 5, value, onChange, label }) {
  const v = Number(value) || 0;
  return (
    <div className="dots" role="group" aria-label={label}>
      {Array.from({ length: n }, (_, i) => i + 1).map((k) => (
        <button key={k} type="button" className={`dot${k <= v ? ' on' : ''}`} aria-label={`${label} ${k}`} aria-pressed={k === v} onClick={() => onChange(k === v ? 0 : k)}>
          <span />
        </button>
      ))}
    </div>
  );
}

const SHADES = ['#E9E7E0', '#CFCCC2', '#9C998E', '#5E5C55', '#141414'];

// Calendarul unei luni. cell(dateIso) → { level 0–4 } sau null pentru zile viitoare.
export function MonthGrid({ y, m, today, cell, onPick }) {
  const n = daysInMonth(y, m);
  const lead = weekdayMon(y, m, 1);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(<div key={`b${i}`} />);
  for (let d = 1; d <= n; d++) {
    const s = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const future = s > today;
    const c = future ? null : cell(s);
    const lv = c ? c.level : 0;
    const style = future ? {} : { background: SHADES[lv], color: lv >= 3 ? '#F7F6F2' : '#141414' };
    const cls = `calCell${future ? ' future' : ''}${s === today ? ' today' : ''}`;
    cells.push(
      onPick && !future
        ? <button key={s} type="button" className={cls} style={{ ...style, padding: 0 }} onClick={() => onPick(s)} aria-label={`Deschide ${d}`}>{d}</button>
        : <div key={s} className={cls} style={style}>{d}</div>
    );
  }
  return (
    <div>
      <div className="cal calHead">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i}>{x}</span>)}</div>
      <div className="cal">{cells}</div>
    </div>
  );
}

export function Legend() {
  return (
    <div className="legend">mai puțin{SHADES.map((c) => <i key={c} style={{ background: c }} />)}mai mult</div>
  );
}

// Grafic de bare simplu. items: [{ x, v, label?, strong }]
export function Bars({ items, max, refValue, refLabel }) {
  const top = Math.max(max || 0, ...items.map((i) => i.v || 0), 1);
  const px = (v) => Math.round((v / top) * 120);
  return (
    <div>
      <div className="bars">
        {refValue ? (
          <>
            <div className="refLine" style={{ bottom: px(refValue) }} />
            <div className="refLabel" style={{ bottom: px(refValue) + 2 }}>{refLabel}</div>
          </>
        ) : null}
        {items.map((it, i) => (
          <div className="bar" key={i}>
            <em>{it.label ?? (it.v === null ? '' : it.v)}</em>
            <div style={{ height: it.v ? Math.max(2, px(it.v)) : 0, background: it.strong ? '#141414' : '#BDBBB2' }} />
          </div>
        ))}
      </div>
      <div className="barLabels">{items.map((it, i) => <span key={i}>{it.x}</span>)}</div>
    </div>
  );
}

export function Meter({ pct }) {
  return <div className="meter"><div style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;
}
