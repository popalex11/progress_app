import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import { useStore } from './lib/store.js';
import { todayIso } from './lib/dates.js';
import Today from './components/Today.jsx';
import History from './components/History.jsx';
import Habits from './components/Habits.jsx';
import Auth from './components/Auth.jsx';

function Main({ user }) {
  const store = useStore(user);
  const [tab, setTab] = useState('azi');
  const [date, setDate] = useState(todayIso());

  // La revenirea în aplicație a doua zi, sari pe ziua nouă.
  useEffect(() => {
    let last = todayIso();
    const onVis = () => {
      const t = todayIso();
      if (document.visibilityState === 'visible' && t !== last) { last = t; setDate(t); }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const go = (t) => {
    setTab(t);
    if (t === 'azi') setDate(todayIso());
    document.querySelector('.scroll')?.scrollTo(0, 0);
  };

  return (
    <div className="shell">
      <main className="scroll">
        {!supabase && tab === 'azi' ? <div className="banner">Mod local: datele stau doar pe acest dispozitiv.</div> : null}
        {tab === 'azi' ? <Today date={date} setDate={setDate} {...store} /> : null}
        {tab === 'istoric' ? <History {...store} onOpenDay={(d) => { setDate(d); setTab('azi'); document.querySelector('.scroll')?.scrollTo(0, 0); }} /> : null}
        {tab === 'obiceiuri' ? <Habits {...store} user={user} onSignOut={() => supabase?.auth.signOut()} /> : null}
      </main>
      <nav className="nav">
        {[['azi', 'Azi'], ['istoric', 'Istoric'], ['obiceiuri', 'Obiceiuri']].map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            {label}<span />
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="shell" />;
  if (supabase && !session) return <div className="shell"><Auth /></div>;
  return <Main user={session?.user || null} key={session?.user?.id || 'local'} />;
}
