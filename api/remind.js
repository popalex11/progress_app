// Trimite notificările de reminder. Supabase (pg_cron) apelează adresa asta o dată pe oră;
// funcția trimite doar abonaților pentru care e acum una dintre orele alese (ex. 16 și 20).
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

const MESSAGES = {
  early: { title: 'Trecere de după-amiază', body: 'Bifează ce ai făcut deja și vezi ce mai rămâne azi.' },
  late: { title: 'Închiderea zilei', body: 'Bifele, somnul, munca și cele trei întrebări de seară.' },
};

function localHour(tz) {
  const h = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: tz || 'Europe/Bucharest' }).format(new Date());
  return Number(h);
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.authorization?.replace('Bearer ', '') || req.query.secret;
  if (!secret || given !== secret) return res.status(401).json({ error: 'unauthorized' });

  webpush.setVapidDetails('mailto:progres@example.invalid', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  const { data: subs, error } = await supabase.from('push_subscriptions').select('endpoint, subscription, hours, tz');
  if (error) return res.status(500).json({ error: error.message });

  const force = req.query.test === '1';
  let sent = 0;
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
    }
  }
  return res.status(200).json({ ok: true, sent });
}
