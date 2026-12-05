-- ============================================================================
-- Cashly. - Fitur Halaman Profil & Pengaturan (Migration 004)
-- Jalankan 1x di Supabase SQL Editor -> New query -> Run
-- Mencakup:
--   1. Kolom profiles.ai_aliases (JSONB) untuk kamus Alias & Singkatan Chat AI
--   2. Kolom transactions.deleted_at (timestamptz) untuk Tempat Sampah 30 hari
--   3. Tabel public.feedback untuk menu Kirim Masukan (dengan RLS + GRANT)
-- ============================================================================

-- 1. ALIAS & SINGKATAN AI DI PROFILES
alter table public.profiles
  add column if not exists ai_aliases jsonb not null default '[]'::jsonb;

-- 2. TEMPAT SAMPAH (SOFT DELETE 30 HARI) DI TRANSACTIONS
alter table public.transactions
  add column if not exists deleted_at timestamptz;

create index if not exists idx_transactions_user_deleted
  on public.transactions(user_id, deleted_at);

-- 3. TABEL FEEDBACK (KIRIM MASUKAN)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kategori text not null default 'saran' check (kategori in ('saran', 'bug', 'pertanyaan', 'lainnya')),
  pesan text not null check (char_length(pesan) between 3 and 2000),
  created_at timestamptz not null default now()
);

grant select, insert on table public.feedback to authenticated;

alter table public.feedback enable row level security;

drop policy if exists "feedback_own_insert" on public.feedback;
create policy "feedback_own_insert"
  on public.feedback
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "feedback_own_select" on public.feedback;
create policy "feedback_own_select"
  on public.feedback
  for select
  using (auth.uid() = user_id);
