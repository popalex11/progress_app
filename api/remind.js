// Trimite notificările de reminder. Supabase (pg_cron) apelează adresa asta o dată pe oră;
// funcția trimite doar abonaților pentru care e acum una dintre orele alese (ex. 16 și 20).
import { createRequire } from 'node:module';
const webpush = createRequire(import.meta.url)('web-push');
import { createClient } from '@supabase/supabase-js';

const MESSAGES = {
  early: { title: 'Trecere de după-amiază', body: 'Bifează ce ai făcut deja și vezi ce mai rămâne azi.' },
  late: { title: 'Închiderea zilei', body: 'Bifele, somnul, munca și cele trei întrebări de seară.' },
};

function localHour(tz) {
  const h = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: tz || 'Europe/Bucharest' }).format(new Date());
  return Number(h);
}

const env = (k) => (process.env[k] || '').trim();

export default async function handler(req, res) {
  try {
    return await run(req, res);
  } catch (e) {
    return res.status(500).json({ error: String(e && e.message || e) });
  }
}

async function run(req, res) {
  const missing = ['CRON_SECRET', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter((k) => !env(k));
  if (missing.length) return res.status(500).json({ error: 'Lipsesc variabile pe Vercel', missing });
  const secret = env('CRON_SECRET');
  const url = new URL(req.url, 'http://x');
  const given = (req.headers.authorization || '').replace('Bearer ', '').trim() || url.searchParams.get('secret');
  if (given !== secret) return res.status(401).json({ error: 'unauthorized' });

  webpush.setVapidDetails('mailto:progres@example.com', env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'));
  const supabase = createClient(env('SUPABASE_URL').replace(/\/rest\/v1\/?$/, '').replace(/\/$/, ''), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

  const { data: subs, error } = await supabase.from('push_subscriptions').select('endpoint, subscription, hours, tz');
  if (error) return res.status(500).json({ error: error.message });

  const force = url.searchParams.get('test') === '1';
  let sent = 0;
  const errors = [];
  for (const s of subs || []) {
    const hour = localHour(s.tz);
    const hours = s.hours || [16, 20];
    if (!force && !hours.includes(hour)) continue;
    const msg = hour >= 19 || hour === Math.max(...hours) ? MESSAGES.late : MESSAGES.early;
    try {
      await webpush.sendNotification(s.subscription, JSON.stringify({ ...msg, tag: `progres-${hour}` }));
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await supabase.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
      else errors.push(String(e.body || e.message || e));
    }
  }
  return res.status(200).json({ ok: true, subscriptions: (subs || []).length, sent, errors });
}
