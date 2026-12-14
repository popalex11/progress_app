import { useState } from 'react';
import { Bars, Chevron, Legend, Meter, MonthGrid } from './ui.jsx';
import { fmt1, monthLabel, todayIso } from '../lib/dates.js';
import { avg, dayScore, habitMonth, habitValue, isDone, monthContext, numberSeries } from '../lib/stats.js';
import { emptyDayView } from '../lib/statsHelpers.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function Kpis({ items }) {
  return (
    <div className={items.length === 3 ? 'kpis3' : 'kpis'}>
      {items.map((k) => <div className="kpi" key={k.label}><b>{k.value}</b><small>{k.label}</small></div>)}
    </div>
  );
}

function Section({ title, children, note }) {
  return (
    <section className="section">
      <h2 className="h2" style={{ marginBottom: 12 }}>{title}</h2>
      {children}
      {note ? <p className="muted" style={{ marginTop: 8 }}>{note}</p> : null}
    </section>
  );
}

function SummaryRow({ name, sub, big, unit, onOpen }) {
  return (
    <button type="button" className="listBtn" onClick={onOpen}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 16 }}>{name}</div>
        <div className="rowSub" style={{ marginTop: 3 }}>{sub}</div>
      </div>
      <div><div className="big">{big}</div><div className="muted" style={{ textAlign: 'right', marginTop: 2, fontSize: 11 }}>{unit}</div></div>
      <Chevron />
    </button>
  );
}

function weekCounts(ctx, days, test) {
  return ctx.weeks.map((w, i) => {
    const dates = ctx.dates.slice(w.from - 1, w.to);
    const started = dates[0] <= ctx.today;
    const v = dates.filter((s) => s <= ctx.today).reduce((a, s) => a + test(days[s] || emptyDayView), 0);
    return { x: `S${i + 1}`, v: started ? v : null, label: started ? String(v) : '' };
  });
}

// O bară pe fiecare zi a lunii; etichete doar din 5 în 5 ca să rămână lizibil.
function dayItems(ctx, days, pick, good) {
  return ctx.dates.map((s) => {
    const day = Number(s.slice(8));
    const raw = s <= ctx.today && days[s] ? pick(days[s]) : null;
    const v = raw === null || raw === undefined || raw === '' ? null : Number(raw);
    return { x: day === 1 || day % 5 === 0 ? day : '', v, label: '', strong: v !== null && good(v) };
  });
}

function HabitDetail({ h, ctx, days }) {
  const s = habitMonth(h, ctx, days);
  const doneLevel = (d) => ({ level: isDone(h, days[d] || emptyDayView) ? 4 : 0 });
  const startsNote = h.start && h.start > ctx.dates[0] ? `Urmărit din ${Number(h.start.slice(8))}.${h.start.slice(5, 7)}.` : null;

  if (h.kind === 'rating5') {
    const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: s.rated.filter((v) => v === n).length }));
    const maxC = Math.max(1, ...dist.map((x) => x.c));
    return (
      <>
        <Kpis items={[{ value: s.rated.length ? fmt1(s.avg) : '—', label: 'media lunii (1–5)' }, { value: dist[0].c, label: 'zile cu nota 5' }]} />
        <Section title="Câte zile cu fiecare notă">
          {dist.map((x) => (
            <div key={x.n} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginBottom: 6 }}><span>Nota {x.n}</span><span style={{ color: 'var(--ink2)' }}>{plural(x.c, 'zi', 'zile')}</span></div>
              <Meter pct={(x.c / maxC) * 100} />
            </div>
          ))}
        </Section>
        <Section title="Pe zile" note="Cu cât mai închis, cu atât nota e mai mare.">
          <MonthGrid y={ctx.y} m={ctx.m} today={ctx.today} cell={(d) => ({ level: Math.max(0, habitValue(h, days[d] || emptyDayView) - 1) })} />
        </Section>
      </>
    );
  }

  const target = h.freq === 'weekly' ? h.perWeek : h.freq === 'daily' ? 7 : null;
  const weekly = weekCounts(ctx, days, (d) => (isDone(h, d) ? 1 : 0)).map((w) => ({ ...w, strong: target ? (w.v || 0) >= target : true }));
  const kpis = h.kind === 'minutes'
    ? [{ value: s.sum, label: 'minute în total' }, { value: s.count, label: 'sesiuni' }]
    : [{ value: s.count, label: h.id === 'compl' ? 'complimente sau discuții' : 'ori luna asta' }, { value: `${s.pct}%`, label: 'din zile' }];
  const types = {};
  if (h.chips?.length) {
    for (const d of s.active) {
      const day = days[d];
      if (day && isDone(h, day)) {
        const t = day.workout || 'Fără tip';
        types[t] = (types[t] || 0) + 1;
      }
    }
  }
  const typeList = Object.entries(types).sort((a, b) => b[1] - a[1]);
  const notes = h.note ? s.active.filter((d) => days[d]?.notes?.[h.id]).map((d) => ({ d, t: days[d].notes[h.id] })).reverse() : [];

  return (
    <>
      <Kpis items={h.chips?.length ? [{ value: s.count, label: 'antrenamente' }, { value: s.active.length - s.count, label: 'zile fără' }] : kpis} />
      <Section title="Pe săptămâni" note={target && target < 7 ? `Negru = săptămâni cu cel puțin ${target}.` : null}>
        <Bars items={weekly} max={7} refValue={target && target < 7 ? target : null} refLabel={target ? `țintă ${target}` : ''} />
      </Section>
      <Section title="Pe zile" note={`Negru = zile bifate.${startsNote ? ` ${startsNote}` : ''}`}>
        <MonthGrid y={ctx.y} m={ctx.m} today={ctx.today} cell={doneLevel} />
      </Section>
      {typeList.length ? (
        <Section title="Pe tipuri de antrenament">
          {typeList.map(([t, c]) => (
            <div key={t} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginBottom: 6 }}><span>{t}</span><span style={{ color: 'var(--ink2)' }}>{plural(c, 'antrenament', 'antrenamente')}</span></div>
              <Meter pct={(c / typeList[0][1]) * 100} />
            </div>
          ))}
        </Section>
      ) : null}
      {notes.length ? (
        <Section title="Notițele tale">
          {notes.map((n) => <div key={n.d} className="setRow" style={{ alignItems: 'flex-start', padding: '10px 0' }}><span className="muted" style={{ flex: 'none', width: 44 }}>{Number(n.d.slice(8))}.{n.d.slice(5, 7)}</span><span style={{ flex: 1, fontSize: 14 }}>{n.t}</span></div>)}
        </Section>
      ) : null}
    </>
  );
}

function SleepDetail({ ctx, days }) {
  const hours = numberSeries(ctx, days, (d) => d.sleepH);
  const rested = numberSeries(ctx, days, (d) => d.rested);
  const over7 = hours.filter((x) => x.v >= 7).length;
  return (
    <>
      <Kpis items={[
        { value: hours.length ? `${fmt1(avg(hours.map((x) => x.v)))} h` : '—', label: 'media pe noapte' },
        { value: `${over7} din ${hours.length}`, label: 'nopți de 7 ore sau peste' },
        { value: rested.length ? fmt1(avg(rested.map((x) => x.v))) : '—', label: 'cât de odihnit (1–10)' },
        { value: hours.length ? `${fmt1(Math.max(...hours.map((x) => x.v)))} h` : '—', label: 'cea mai lungă noapte' },
      ]} />
      <Section title="Ore dormite pe noapte" note="Negru = 7 ore sau peste. Linia punctată = 7 ore.">
        <Bars items={dayItems(ctx, days, (d) => d.sleepH, (v) => v >= 7)} max={10} refValue={7} refLabel="7 h" />
      </Section>
      {rested.length ? (
        <Section title="Cât de odihnit te-ai simțit">
          <Bars items={dayItems(ctx, days, (d) => d.rested, (v) => v >= 7)} max={10} />
        </Section>
      ) : null}
    </>
  );
}

function QuestionDetail({ q, ctx, days }) {
  const series = numberSeries(ctx, days, (d) => d.q?.[q.id]);
  const good = q.good === 'low' ? (v) => v <= 2 : (v) => v >= 4;
  return (
    <>
      <Kpis items={[
        { value: series.length ? fmt1(avg(series.map((x) => x.v))) : '—', label: 'media lunii (1–5)' },
        { value: series.filter((x) => good(x.v)).length, label: q.good === 'low' ? 'zile liniștite (1–2)' : 'zile bune (4–5)' },
      ]} />
      <Section title="Pe zile" note={q.good === 'low' ? 'Negru = stres scăzut (1–2).' : 'Negru = 4 sau 5.'}>
        <Bars items={dayItems(ctx, days, (d) => d.q?.[q.id], good)} max={5} />
      </Section>
      <Section title="Calendar" note="Cu cât mai închis, cu atât nota e mai mare.">
        <MonthGrid y={ctx.y} m={ctx.m} today={ctx.today} cell={(d) => ({ level: Math.max(0, (days[d]?.q?.[q.id] || 1) - 1) })} />
      </Section>
    </>
  );
}

export default function History({ settings, days, onOpenDay }) {
  const today = todayIso();
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [detail, setDetailRaw] = useState(null);
  const setDetail = (id) => { setDetailRaw(id); requestAnimationFrame(() => document.querySelector('.scroll')?.scrollTo(0, 0)); };
  const [workView, setWorkView] = useState('luna');
  const ctx = { ...monthContext(ym.y, ym.m, today), y: ym.y, m: ym.m, today };
  const isCurrent = ctx.dates[0] <= today && today <= ctx.dates[ctx.dates.length - 1];
  const habits = settings.habits.filter((h) => h.status !== 'archived');
  const shift = (k) => setYm(({ y, m }) => { const d = new Date(y, m + k, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  if (detail) {
    const h = habits.find((x) => x.id === detail);
    const q = settings.questions.find((x) => x.id === detail);
    const title = h ? h.name : q ? q.label : 'Somn';
    return (
      <div>
        <div className="sticky">
          <button type="button" className="back" onClick={() => setDetail(null)}><Chevron dir="left" color="#141414" />Istoric</button>
        </div>
        <div className="eyebrow" style={{ marginTop: 6 }}>{monthLabel(ym.y, ym.m)}</div>
        <h1 className="h1" style={{ fontSize: 40 }}>{title}</h1>
        {h ? <HabitDetail h={h} ctx={ctx} days={days} /> : q ? <QuestionDetail q={q} ctx={ctx} days={days} /> : <SleepDetail ctx={ctx} days={days} />}
      </div>
    );
  }

  const sleep = numberSeries(ctx, days, (d) => d.sleepH);
  const work = settings.work.fields.map((f) => ({ ...f, total: ctx.elapsed.reduce((a, s) => a + (Number(days[s]?.work?.[f.id]) || 0), 0) }));

  return (
    <div>
      <div className="dayNav">
        <button type="button" className="iconBtn" aria-label="Luna anterioară" onClick={() => shift(-1)}><Chevron dir="left" color="#141414" /></button>
        <div className="eyebrow">{monthLabel(ym.y, ym.m)}</div>
        <button type="button" className="iconBtn" aria-label="Luna următoare" disabled={isCurrent} onClick={() => shift(1)}><Chevron color="#141414" /></button>
      </div>
      <h1 className="h1">Istoric</h1>
      <MonthGrid y={ym.y} m={ym.m} today={today} onPick={onOpenDay}
        cell={(d) => { const day = days[d]; if (!day) return { level: 0 }; const sc = dayScore(settings.habits.filter((h) => h.status === 'active' && (!h.start || h.start <= d)), day); return { level: Math.round(sc.pct / 25) }; }} />
      <Legend />
      <p className="muted" style={{ marginTop: 6 }}>Apasă pe o zi ca s-o corectezi.</p>

      <section className="section">
        <h2 className="h2">Obiceiuri · luna asta</h2>
        {habits.map((h) => {
          const s = habitMonth(h, ctx, days);
          if (h.kind === 'rating5') {
            const fives = s.rated.filter((v) => v === 5).length;
            return <SummaryRow key={h.id} name={h.name} big={s.rated.length ? fmt1(s.avg) : '—'} unit="media, 1–5" sub={plural(fives, 'zi cu nota 5', 'zile cu nota 5')} onOpen={() => setDetail(h.id)} />;
          }
          if (h.kind === 'minutes') return <SummaryRow key={h.id} name={h.name} big={s.sum} unit="minute" sub={`${plural(s.count, 'sesiune', 'sesiuni')} · ${s.pct}% din zile`} onOpen={() => setDetail(h.id)} />;
          const unit = h.id === 'sala' ? (s.count === 1 ? 'antrenament' : 'antrenamente') : h.id === 'compl' ? 'complimente' : s.count === 1 ? 'dată' : 'ori';
          return <SummaryRow key={h.id} name={h.name} big={s.count} unit={unit} sub={`${s.pct}% din zile${h.status === 'paused' ? ' · în pauză' : ''}`} onOpen={() => setDetail(h.id)} />;
        })}
        <SummaryRow name="Somn" big={sleep.length ? `${fmt1(avg(sleep.map((x) => x.v)))} h` : '—'} unit="media pe noapte"
          sub={plural(sleep.filter((x) => x.v >= 7).length, 'noapte de 7 ore sau peste', 'nopți de 7 ore sau peste')} onOpen={() => setDetail('somn')} />
      </section>

      <section className="section">
        <h2 className="h2">Cum te-ai simțit</h2>
        {settings.questions.map((q) => {
          const series = numberSeries(ctx, days, (d) => d.q?.[q.id]);
          const good = q.good === 'low' ? (v) => v <= 2 : (v) => v >= 4;
          return <SummaryRow key={q.id} name={q.label} big={series.length ? fmt1(avg(series.map((x) => x.v))) : '—'} unit="media, 1–5"
            sub={plural(series.filter((x) => good(x.v)).length, q.good === 'low' ? 'zi liniștită' : 'zi bună', q.good === 'low' ? 'zile liniștite' : 'zile bune')} onOpen={() => setDetail(q.id)} />;
        })}
      </section>

      {settings.work.visible ? (
        <section className="section">
          <h2 className="h2" style={{ marginBottom: 10 }}>Muncă</h2>
          <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
            <button type="button" className={`pill${workView === 'luna' ? ' on' : ''}`} onClick={() => setWorkView('luna')}>Luna asta</button>
            <button type="button" className={`pill${workView === 'sapt' ? ' on' : ''}`} onClick={() => setWorkView('sapt')}>Pe săptămâni</button>
          </div>
          {workView === 'luna' ? (
            <div className="kpis3">{work.map((f) => <div className="kpi" key={f.id}><b>{f.total}</b><small>{f.label.toLowerCase()}</small></div>)}</div>
          ) : (
            <table className="table">
              <thead><tr><th>Săptămâna</th>{work.map((f) => <th key={f.id}>{f.label.replace(' date', '')}</th>)}</tr></thead>
              <tbody>
                {ctx.weeks.map((w) => {
                  const dates = ctx.dates.slice(w.from - 1, w.to);
                  const started = dates[0] <= today;
                  const now = dates[0] <= today && today <= dates[dates.length - 1];
                  return (
                    <tr key={w.label} style={{ color: started ? 'var(--ink)' : 'var(--ink3)' }}>
                      <td>{w.label}{now ? ' · acum' : ''}</td>
                      {work.map((f) => <td key={f.id}>{started ? dates.filter((s) => s <= today).reduce((a, s) => a + (Number(days[s]?.work?.[f.id]) || 0), 0) : '—'}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      ) : null}
    </div>
  );
}
