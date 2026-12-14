import { useEffect, useState } from 'react';
import { supabase, VAPID_PUBLIC_KEY } from '../lib/supabase.js';

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const HOURS = [7, 8, 9, 12, 14, 16, 18, 19, 20, 21, 22];

export default function Notifications({ settings, updateSettings, user }) {
  const [state, setState] = useState('checking');
  const hours = settings.reminders?.hours || [16, 20];
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
  const configured = !!(supabase && user && VAPID_PUBLIC_KEY);

  useEffect(() => {
    if (!supported) { setState('unsupported'); return; }
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((sub) => setState(sub ? 'on' : 'off')).catch(() => setState('off'));
  }, [supported]);

  const saveSub = async (sub, hrs) => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Bucharest';
    await supabase.from('push_subscriptions').upsert({ endpoint: sub.endpoint, user_id: user.id, subscription: sub.toJSON(), hours: hrs, tz });
  };

  const enable = async () => {
    try {
      setState('working');
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('denied'); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) });
      await saveSub(sub, hours);
      setState('on');
    } catch (e) {
      console.warn(e);
      setState('error');
    }
  };

  const disable = async () => {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await supabase?.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      await sub.unsubscribe();
    }
    setState('off');
  };

  const toggleHour = async (h) => {
    const next = hours.includes(h) ? hours.filter((x) => x !== h) : [...hours, h].sort((a, b) => a - b);
    updateSettings((s) => ({ ...s, reminders: { ...s.reminders, hours: next } }));
    if (state === 'on' && configured) {
      await supabase.from('push_subscriptions').update({ hours: next }).eq('user_id', user.id);
    }
  };

  let status;
  if (!supported) status = standalone ? 'Telefonul nu permite notificări aici.' : 'Pe iPhone, notificările merg după ce adaugi aplicația pe ecranul principal din Safari.';
  else if (!configured) status = 'Notificările pornesc după ce aplicația e legată de server.';
  else if (state === 'denied') status = 'Ai refuzat notificările. Le poți permite din Setări › Notificări › Progres.';
  else if (state === 'error') status = 'Nu s-au putut activa. Încearcă din nou.';

  return (
    <div style={{ borderBottom: '1px solid var(--line)', padding: '10px 0' }}>
      <div className="setRow" style={{ borderBottom: 'none', minHeight: 40 }}>
        <span>Notificări</span>
        {supported && configured ? (
          state === 'on'
            ? <button type="button" className="linkBtn" onClick={disable}>Oprește</button>
            : <button type="button" className="pill on" onClick={enable} disabled={state === 'working'}>Activează</button>
        ) : null}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {HOURS.map((h) => (
          <button key={h} type="button" className={`chip${hours.includes(h) ? ' on' : ''}`} onClick={() => toggleHour(h)} aria-pressed={hours.includes(h)}>{h}:00</button>
        ))}
      </div>
      {status ? <p className="muted" style={{ marginTop: 8 }}>{status}</p> : state === 'on' ? <p className="muted" style={{ marginTop: 8 }}>Activate pe acest dispozitiv.</p> : null}
    </div>
  );
}
