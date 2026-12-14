# Progres zilnic

Aplicația personală a lui Alex pentru obiceiuri, somn, întrebările de seară și muncă.
Merge pe iPhone (instalată din Safari) și pe laptop, cu datele sincronizate prin Supabase.

## Cum rulează
- `npm install`, apoi `npm run dev` pentru lucru local (fără `.env.local` merge în mod local, fără cont).
- `npm run build` creează versiunea de publicat.

## Configurare (o singură dată)
1. Supabase: rulează `supabase/schema.sql` în SQL Editor.
2. Vercel: importă repository-ul și pune variabilele din `.env.example` la Settings › Environment Variables.
3. Notificări: activează `pg_cron` și `pg_net` în Supabase, apoi rulează `supabase/cron.sql` cu adresa și secretul tău.

## Pe iPhone
Deschide adresa în Safari › Share › Adaugă pe ecranul principal. Deschide aplicația de pe ecran,
intră în cont, apoi Obiceiuri › Setări › Notificări › Activează.
