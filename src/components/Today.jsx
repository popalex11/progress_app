import { CheckIcon, Chevron, Dots, Stepper } from './ui.jsx';
import { addDays, fmt1, longLabel, todayIso } from '../lib/dates.js';
import { dayScore, habitValue } from '../lib/stats.js';
import { emptyDay } from '../lib/defaults.js';

const QUOTES = [
  'Ziua nu trebuie să fie perfectă. Doar bifată cinstit.',
  'Puțin, dar în fiecare zi.',
  'Nu lanțul contează, ci direcția.',
  'Un obicei nou pe rând.',
  'Azi e suficient să fii prezent.',
];

function HabitRow({ h, day, set, setNote, setWorkout }) {
  const v = habitValue(h, day);
  const done = h.kind === 'rating5' ? v >= 3 : v > 0;
  const sub = h.id === 'sala' && done && day.workout ? day.workout : h.hint;
  return (
    <div className="row">
      <div className="rowMain">
        {h.kind === 'check' ? (
          <button type="button" className={`check${done ? ' on' : ''}`} aria-label={`Bifează ${h.name}`} aria-pressed={done} onClick={() => set(done ? 0 : true)}>
            {done ? <CheckIcon /> : null}
          </button>
        ) : (
          <div className={`ind${done ? ' on' : ''}`} aria-hidden="true" />
        )}
        <div className="rowText">
          <div className="rowName">{h.name}</div>
          {sub ? <div className="rowSub">{sub}</div> : null}
        </div>
        {h.kind === 'minutes' ? <Stepper label={h.name} value={v} step={5} onChange={set} format={(x) => `${x}′`} /> : null}
        {h.kind === 'count' ? <Stepper label={h.name} value={v} onChange={set} /> : null}
        {h.kind === 'rating5' ? <Dots label={h.name} value={v} onChange={set} /> : null}
      </div>
      {h.chips?.length && done ? (
        <div className="chips">
          {h.chips.map((c) => (
            <button key={c} type="button" className={`chip${day.workout === c ? ' on' : ''}`} onClick={() => setWorkout(day.workout === c ? null : c)}>{c}</button>
          ))}
        </div>
      ) : null}
      {h.note && done ? (
        <div style={{ padding: '6px 0 6px 44px' }}>
          <input className="noteInput" aria-label={`Notă despre ${h.name}`} placeholder="Mai pe larg (opțional)" value={day.notes?.[h.id] || ''} onChange={(e) => setNote(e.target.value)} />
        </div>
      ) : null}
    </div>
  );
}

export default function Today({ date, setDate, settings, days, updateDay }) {
  const today = todayIso();
  const day = { ...emptyDay(), ...(days[date] || {}) };
  const habits = settings.habits.filter((h) => h.status === 'active' && (!h.start || h.start <= date));
  const score = dayScore(habits, day);
  const zones = [...new Set(habits.map((h) => h.zone))];
  const up = (fn) => updateDay(date, fn);
  const quote = QUOTES[Number(date.slice(8)) % QUOTES.length];

  return (
    <div>
      <div className="dayNav">
        <button type="button" className="iconBtn" aria-label="Ziua anterioară" onClick={() => setDate(addDays(date, -1))}><Chevron dir="left" color="#141414" /></button>
        <div className="eyebrow">{date === today ? 'Azi' : 'Corectezi o zi trecută'}</div>
        <button type="button" className="iconBtn" aria-label="Ziua următoare" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}><Chevron color="#141414" /></button>
      </div>
      <h1 className="h1">{longLabel(date)}</h1>
      <p className="quote">{quote}</p>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ink2)', marginBottom: 8 }}>
        <span>{score.done} din {score.total} obiceiuri</span><span>{score.pct}%</span>
      </div>
      <div className="progress"><div style={{ width: `${score.pct}%` }} /></div>

      {zones.map((z) => (
        <section className="section" key={z}>
          <h2 className="h2">{z}</h2>
          {habits.filter((h) => h.zone === z).map((h) => (
            <HabitRow key={h.id} h={h} day={day}
              set={(val) => up((d) => ({ ...d, v: { ...d.v, [h.id]: val } }))}
              setNote={(t) => up((d) => ({ ...d, notes: { ...d.notes, [h.id]: t } }))}
              setWorkout={(w) => up((d) => ({ ...d, workout: w }))} />
          ))}
        </section>
      ))}

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 8 }}>Somn</h2>
        <div className="setRow" style={{ borderBottom: 'none' }}>
          <span style={{ fontSize: 16 }}>Ore dormite</span>
          <Stepper label="Ore dormite" value={day.sleepH ?? 7} step={0.5} max={16} format={(x) => `${fmt1(x)} h`}
            onChange={(x) => up((d) => ({ ...d, sleepH: x }))} />
        </div>
        {day.sleepH === null || day.sleepH === undefined ? <div className="muted" style={{ marginTop: -6 }}>Necompletat încă. Apasă + sau − ca să salvezi.</div> : null}
        <div style={{ fontSize: 14, color: 'var(--ink2)', margin: '12px 0 8px' }}>Cât de odihnit te-ai simțit azi</div>
        <div className="scale10" role="group" aria-label="Cât de odihnit, 1–10">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((k) => (
            <button key={k} type="button" className={day.rested === k ? 'on' : ''} aria-pressed={day.rested === k}
              onClick={() => up((d) => ({ ...d, rested: d.rested === k ? null : k }))}>{k}</button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="h2">Seara · întrebările zilei</h2>
        {settings.questions.map((q) => (
          <div key={q.id} className="setRow">
            <span style={{ fontSize: 16 }}>{q.label}</span>
            <Dots label={q.label} value={day.q?.[q.id] || 0} onChange={(k) => up((d) => ({ ...d, q: { ...d.q, [q.id]: k || null } }))} />
          </div>
        ))}
        <p className="muted" style={{ marginTop: 10 }}>Jurnalul scris rămâne în caiet.</p>
      </section>

      {settings.work.visible ? (
        <section className="card">
          <h2 className="h2" style={{ marginBottom: 6 }}>Muncă</h2>
          {settings.work.fields.map((f) => (
            <div key={f.id} className="setRow" style={{ borderBottom: 'none', minHeight: 48 }}>
              <span style={{ fontSize: 16 }}>{f.label}</span>
              <Stepper label={f.label} value={day.work?.[f.id] || 0} onChange={(x) => up((d) => ({ ...d, work: { ...d.work, [f.id]: x } }))} />
            </div>
          ))}
          <label className="field">
            <span>Ce am făcut azi</span>
            <textarea className="textarea" rows={3} placeholder="Opțional, mai pe larg" value={day.workText || ''}
              onChange={(e) => up((d) => ({ ...d, workText: e.target.value }))} />
          </label>
        </section>
      ) : null}
    </div>
  );
}
