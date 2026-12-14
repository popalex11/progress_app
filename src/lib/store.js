import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { defaultSettings, emptyDay } from './defaults.js';
import { todayIso } from './dates.js';

// Datele stau întâi pe dispozitiv (merg și fără internet),
// apoi se sincronizează cu Supabase când există cont.

const LS_SETTINGS = 'progres:settings';
const LS_DAYS = 'progres:days';
const LS_DIRTY = 'progres:dirty';

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* spațiu plin: datele rămân în memorie până la sincronizare */
  }
}

export function useStore(user) {
  const [settings, setSettings] = useState(() => readLocal(LS_SETTINGS, null) || { ...defaultSettings(todayIso()), _t: 0 });
  const [days, setDays] = useState(() => readLocal(LS_DAYS, {}));
  const [sync, setSync] = useState(supabase ? 'idle' : 'local');
  const dirty = useRef(readLocal(LS_DIRTY, { settings: false, days: [] }));
  const timer = useRef(null);

  const persistDirty = () => writeLocal(LS_DIRTY, dirty.current);

  const push = useCallback(async () => {
    if (!supabase || !user) return;
    const d = dirty.current;
    if (!d.settings && d.days.length === 0) return;
    setSync('saving');
    try {
      const curSettings = readLocal(LS_SETTINGS, null);
      const curDays = readLocal(LS_DAYS, {});
      if (d.settings && curSettings) {
        const { error } = await supabase.from('app_state').upsert({ user_id: user.id, settings: curSettings, updated_at: new Date().toISOString() });
        if (error) throw error;
      }
      if (d.days.length) {
        const rows = d.days.map((date) => ({ user_id: user.id, date, data: curDays[date] || emptyDay(), updated_at: new Date().toISOString() }));
        const { error } = await supabase.from('days').upsert(rows);
        if (error) throw error;
      }
      dirty.current = { settings: false, days: [] };
      persistDirty();
      setSync('saved');
    } catch (e) {
      console.warn('sync', e);
      setSync('offline');
    }
  }, [user]);

  const schedulePush = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(push, 1200);
  }, [push]);

  // Prima încărcare din cloud, cu îmbinare pe zile (câștigă cea mai nouă).
  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    (async () => {
      setSync('loading');
      try {
        const [{ data: st, error: e1 }, { data: rows, error: e2 }] = await Promise.all([
          supabase.from('app_state').select('settings').eq('user_id', user.id).maybeSingle(),
          supabase.from('days').select('date,data').eq('user_id', user.id),
        ]);
        if (e1 || e2) throw e1 || e2;
        if (cancelled) return;
        const localS = readLocal(LS_SETTINGS, null);
        if (st?.settings && (!localS || (st.settings._t || 0) >= (localS._t || 0))) {
          setSettings(st.settings);
          writeLocal(LS_SETTINGS, st.settings);
        } else if (localS) {
          dirty.current.settings = true;
        }
        const localD = readLocal(LS_DAYS, {});
        const merged = { ...localD };
        for (const r of rows || []) {
          const l = localD[r.date];
          if (!l || (r.data?._t || 0) >= (l._t || 0)) merged[r.date] = r.data;
          else if (!dirty.current.days.includes(r.date)) dirty.current.days.push(r.date);
        }
        for (const date of Object.keys(localD)) {
          if (!(rows || []).some((r) => r.date === date) && !dirty.current.days.includes(date)) dirty.current.days.push(date);
        }
        setDays(merged);
        writeLocal(LS_DAYS, merged);
        persistDirty();
        setSync('saved');
        push();
      } catch (e) {
        console.warn('load', e);
        if (!cancelled) setSync('offline');
      }
    })();
    return () => { cancelled = true; };
  }, [user, push]);

  // Reîncearcă la revenirea internetului sau a aplicației în prim-plan.
  useEffect(() => {
    const retry = () => push();
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', retry);
    return () => {
      window.removeEventListener('online', retry);
      document.removeEventListener('visibilitychange', retry);
    };
  }, [push]);

  const updateDay = useCallback((date, fn) => {
    setDays((prev) => {
      const cur = { ...emptyDay(), ...(prev[date] || {}) };
      const next = { ...fn(cur), _t: Date.now() };
      const all = { ...prev, [date]: next };
      writeLocal(LS_DAYS, all);
      if (!dirty.current.days.includes(date)) dirty.current.days.push(date);
      persistDirty();
      return all;
    });
    schedulePush();
  }, [schedulePush]);

  const updateSettings = useCallback((fn) => {
    setSettings((prev) => {
      const next = { ...fn(prev), _t: Date.now() };
      writeLocal(LS_SETTINGS, next);
      dirty.current.settings = true;
      persistDirty();
      return next;
    });
    schedulePush();
  }, [schedulePush]);

  return { settings, days, updateDay, updateSettings, sync };
}
