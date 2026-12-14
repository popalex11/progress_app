-- Rulează după ce aplicația e pe Vercel. Înlocuiește ADRESA și SECRETUL.
-- Supabase › Database › Extensions: activează pg_cron și pg_net, apoi rulează:

select cron.schedule(
  'progres-reminders',
  '0 * * * *',  -- la fiecare oră fixă; funcția alege orele 16 și 20 ora României
  $$
  select net.http_get(
    url := 'https://ADRESA.vercel.app/api/remind',
    headers := jsonb_build_object('Authorization', 'Bearer SECRETUL')
  );
  $$
);
