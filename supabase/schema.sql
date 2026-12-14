-- Rulează o singură dată în Supabase › SQL Editor › New query.

create table if not exists public.app_state (
  user_id uuid primary key references auth.users on delete cascade,
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.days (
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  subscription jsonb not null,
  hours int[] not null default '{16,20}',
  tz text not null default 'Europe/Bucharest',
  created_at timestamptz not null default now()
);

alter table public.app_state enable row level security;
alter table public.days enable row level security;
alter table public.push_subscriptions enable row level security;

-- Fiecare utilizator vede și modifică doar rândurile lui.
create policy "own app_state" on public.app_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own days" on public.days for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own push" on public.push_subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Proiectele Supabase noi nu mai dau acces automat la tabele: îl dăm explicit.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.app_state, public.days, public.push_subscriptions to authenticated, service_role;
