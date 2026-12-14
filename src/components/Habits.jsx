import { useState } from 'react';
import { Chevron } from './ui.jsx';
import { FREQS, KINDS, ZONES } from '../lib/defaults.js';
import { addDays, todayIso } from '../lib/dates.js';
import { habitMonth, monthContext } from '../lib/stats.js';
import { emptyDayView } from '../lib/statsHelpers.js';
import { isDone } from '../lib/stats.js';
import Notifications from './Notifications.jsx';

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'obicei';

function describe(h) {
  const f = h.freq === 'weekly' ? `${h.perWeek || 3} pe săptămână` : FREQS[h.freq].toLowerCase();
  return `${h.zone} · ${f} · ${KINDS[h.kind].toLowerCase()}`;
}

// Cât de stabil e un obicei: procentul din ultimele 21 de zile.
function stability(h, days) {
  const today = todayIso();
  let ok = 0;
  let n = 0;
  for (let i = 0; i < 21; i++) {
    const d = addDays(today, -i);
    if (h.start && d < h.start) break;
    n++;
    if (isDone(h, days[d] || emptyDayView)) ok++;
  }
  return { pct: n ? Math.round((ok * 100) / n) : 0, n };
}

function HabitForm({ initial, onSave, onCancel, onStatus, isNew }) {
  const [f, setF] = useState(() => ({ name: '', zone: 'Minte', kind: 'check', freq: 'daily', perWeek: 3, hint: '', chips: [], note: false, ...initial }));
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  return (
    <div className="card" style={{ marginTop: 12 }}>
      <label className="field" style={{ marginTop: 0 }}><span>Nume</span><input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="ex. Citit" /></label>
      <div className="field"><span>Zonă</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{ZONES.map((z) => <button type="button" key={z} className={`chip${f.zone === z ? ' on' : ''}`} onClick={() => set('zone', z)}>{z}</button>)}</div>
      </div>
      <div className="field"><span>Cum se bifează</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{Object.entries(KINDS).map(([k, l]) => <button type="button" key={k} className={`chip${f.kind === k ? ' on' : ''}`} onClick={() => set('kind', k)}>{l}</button>)}</div>
      </div>
      <div className="field"><span>Frecvență</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{Object.entries(FREQS).map(([k, l]) => <button type="button" key={k} className={`chip${f.freq === k ? ' on' : ''}`} onClick={() => set('freq', k)}>{k === 'weekly' ? 'De N ori pe săpt.' : l}</button>)}</div>
        {f.freq === 'weekly' ? (
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{[1, 2, 3, 4, 5, 6].map((n) => <button type="button" key={n} className={`chip${f.perWeek === n ? ' on' : ''}`} onClick={() => set('perWeek', n)}>{n}</button>)}</div>
        ) : null}
      </div>
      <label className="field"><span>Text mic sub nume (opțional)</span><input className="input" value={f.hint} onChange={(e) => set('hint', e.target.value)} placeholder="ex. în caiet" /></label>
      {f.kind === 'check' ? (
        <label className="field"><span>Variante de ales când bifezi (opțional, separate prin virgulă)</span>
          <input className="input" value={(f.chips || []).join(', ')} onChange={(e) => set('chips', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} placeholder="ex. Forță, Funcțional" />
        </label>
      ) : null}
      <label className="setRow" style={{ borderBottom: 'none' }}>
        <span>Câmp de notă când e bifat</span>
        <input type="checkbox" checked={!!f.note} onChange={(e) => set('note', e.target.checked)} style={{ width: 22, height: 22 }} />
      </label>
      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <button type="button" className="primary" disabled={!f.name.trim()} onClick={() => onSave({ ...f, name: f.name.trim() })}>{isNew ? 'Adaugă' : 'Salvează'}</button>
        <button type="button" className="ghost" onClick={onCancel}>Renunță</button>
      </div>
      {!isNew && onStatus ? (
        <div style={{ display: 'flex', gap: 16, marginTop: 10 }}>
          {f.status === 'paused'
            ? <button type="button" className="linkBtn" onClick={() => onStatus('active')}>Reactivează</button>
            : <button type="button" className="linkBtn" onClick={() => onStatus('paused')}>Pune pe pauză</button>}
          <button type="button" className="linkBtn" onClick={() => onStatus('archived')}>Arhivează</button>
        </div>
      ) : null}
    </div>
  );
}

export default function Habits({ settings, days, updateSettings, user, onSignOut, sync }) {
  const [editing, setEditing] = useState(null); // id | 'new' | null
  const today = todayIso();
  const active = settings.habits.filter((h) => h.status === 'active');
  const paused = settings.habits.filter((h) => h.status === 'paused');
  const archived = settings.habits.filter((h) => h.status === 'archived');
  const next = settings.queue[0];
  const newest = active.find((h) => h.id === settings.building) || null;
  const st = newest ? stability(newest, days) : null;
  const ready = st && st.n >= 21 && st.pct >= 70;

  const addFromQueue = () => updateSettings((s) => ({
    ...s,
    habits: [...s.habits, { ...s.queue[0], status: 'active', start: today }],
    queue: s.queue.slice(1),
    building: s.queue[0].id,
  }));

  const saveHabit = (id, data) => updateSettings((s) => {
    if (id === 'new') {
      let nid = slug(data.name);
      while (s.habits.some((h) => h.id === nid)) nid += '-2';
      return { ...s, habits: [...s.habits, { ...data, id: nid, status: 'active', start: today }] };
    }
    return { ...s, habits: s.habits.map((h) => (h.id === id ? { ...h, ...data } : h)) };
  });

  const setStatus = (id, status) => updateSettings((s) => ({ ...s, habits: s.habits.map((h) => (h.id === id ? { ...h, status } : h)) }));
  const move = (id, k) => updateSettings((s) => {
    const arr = [...s.habits];
    const i = arr.findIndex((h) => h.id === id);
    const j = i + k;
    if (j < 0 || j >= arr.length) return s;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    return { ...s, habits: arr };
  });

  const ctx = { ...monthContext(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, today) };

  const row = (h) => (
    <div key={h.id}>
      <button type="button" className="listBtn" style={{ minHeight: 56 }} onClick={() => setEditing(editing === h.id ? null : h.id)}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, color: h.status === 'active' ? 'var(--ink)' : 'var(--ink2)' }}>{h.name}</div>
          <div className="rowSub">{describe(h)} · {habitMonth(h, ctx, days).pct}% luna asta</div>
        </div>
        <Chevron />
      </button>
      {editing === h.id ? (
        <>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button type="button" className="pill" onClick={() => move(h.id, -1)}>Mută mai sus</button>
            <button type="button" className="pill" onClick={() => move(h.id, 1)}>Mută mai jos</button>
          </div>
          <HabitForm initial={h} onCancel={() => setEditing(null)} onSave={(d) => { saveHabit(h.id, d); setEditing(null); }}
            onStatus={(s) => { setStatus(h.id, s); setEditing(null); }} />
        </>
      ) : null}
    </div>
  );

  return (
    <div>
      <h1 className="h1" style={{ marginTop: 22 }}>Obiceiuri</h1>

      {next ? (
        <section className="card" style={{ marginTop: 0, borderColor: 'var(--ink)' }}>
          <div className="eyebrow">Următorul obicei</div>
          <div className="serifNum" style={{ fontSize: 30, margin: '8px 0 6px' }}>{next.name}</div>
          <p style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--ink2)', margin: '0 0 14px' }}>
            {newest ? (ready
              ? `${newest.name} e stabil: ${st.pct}% în ultimele 3 săptămâni. E un moment bun pentru următorul.`
              : `Recomandat după ce ${newest.name.toLowerCase()} trece de 70% trei săptămâni la rând. Acum: ${st.pct}% în ${st.n} ${st.n === 1 ? 'zi' : 'zile'}.`) : ''}
          </p>
          <button type="button" className="primary" onClick={addFromQueue}>Adaugă acum</button>
        </section>
      ) : null}

      <section className="section">
        <h2 className="h2">Active</h2>
        {active.map(row)}
        {editing === 'new'
          ? <HabitForm isNew onCancel={() => setEditing(null)} onSave={(d) => { saveHabit('new', d); setEditing(null); }} />
          : <button type="button" className="ghost" style={{ marginTop: 14 }} onClick={() => setEditing('new')}>Adaugă obicei nou</button>}
      </section>

      {settings.queue.length > 1 ? (
        <section className="section">
          <h2 className="h2">În așteptare</h2>
          {settings.queue.slice(1).map((q) => <div key={q.id} className="setRow"><span style={{ color: 'var(--ink2)' }}>{q.name}</span><span className="muted">{q.zone}</span></div>)}
        </section>
      ) : null}

      {paused.length ? <section className="section"><h2 className="h2">În pauză</h2>{paused.map(row)}</section> : null}
      {archived.length ? (
        <section className="section">
          <h2 className="h2">Arhivate</h2>
          {archived.map((h) => <div key={h.id} className="setRow"><span style={{ color: 'var(--ink2)' }}>{h.name}</span><button type="button" className="linkBtn" onClick={() => setStatus(h.id, 'active')}>Reactivează</button></div>)}
        </section>
      ) : null}

      <section className="section">
        <h2 className="h2">Setări</h2>
        <Notifications settings={settings} updateSettings={updateSettings} user={user} />
        <label className="setRow">
          <span>Secțiunea Muncă</span>
          <input type="checkbox" checked={settings.work.visible} onChange={(e) => updateSettings((s) => ({ ...s, work: { ...s.work, visible: e.target.checked } }))} style={{ width: 22, height: 22 }} />
        </label>
        <div className="setRow"><span>Sincronizare</span><span className="muted">{{ local: 'doar pe acest dispozitiv', idle: '—', loading: 'se încarcă…', saving: 'se salvează…', saved: 'la zi', offline: 'offline, reîncearcă singură' }[sync]}</span></div>
        {user ? <div className="setRow"><span className="muted" style={{ fontSize: 14 }}>{user.email}</span><button type="button" className="linkBtn" onClick={onSignOut}>Ieși din cont</button></div> : null}
        <div className="setRow">
          <span>Copie de siguranță</span>
          <button type="button" className="linkBtn" onClick={() => {
            const blob = new Blob([JSON.stringify({ settings, days }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `progres-${today}.json`;
            a.click();
          }}>Descarcă</button>
        </div>
      </section>
    </div>
  );
}
