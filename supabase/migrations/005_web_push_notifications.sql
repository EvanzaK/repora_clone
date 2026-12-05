-- ============================================================================
-- Cashly. - Web Push Notification (iPhone PWA & Android) (Migration 005)
-- Jalankan 1x di Supabase SQL Editor -> New query -> Run
-- Mencakup:
--   1. Tabel public.push_subscriptions (endpoint push per perangkat + RLS)
--   2. Kolom notif_prefs & penanda kiriman harian pada public.profiles
-- ============================================================================

-- 1. TABEL SUBSCRIPTION PERANGKAT WEB PUSH
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  device_label text not null default 'Perangkat Web',
  created_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions(user_id);

grant select, insert, update, delete on table public.push_subscriptions to authenticated, service_role;
grant select, update on table public.profiles to service_role;
grant select on table public.debts, public.recurring_rules to service_role;

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_own" on public.push_subscriptions;
create policy "push_subscriptions_own"
  on public.push_subscriptions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. PREFERENSI NOTIFIKASI & PENANDA KIRIMAN HARIAN DI PROFILES
alter table public.profiles
  add column if not exists notif_prefs jsonb not null default '{"pengingatHarian":false,"jamPengingat":"20:00","pengingatUtang":true,"pengingatAutomasi":true}'::jsonb;

alter table public.profiles
  add column if not exists last_daily_push_date date;

alter table public.profiles
  add column if not exists last_debt_push_date date;

alter table public.profiles
  add column if not exists last_auto_push_date date;
