-- ============================================================================
-- Cashly. — Skema Database PostgreSQL (Supabase) + Row Level Security (RLS)
-- Jalankan file ini di Supabase SQL Editor (Project -> SQL Editor -> New Query)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (1-to-1 dengan auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null default 'Pengguna',
  awal_periode integer not null default 1 check (awal_periode between 1 and 28),
  dompet_default_id uuid,
  persen_kebutuhan integer not null default 50 check (persen_kebutuhan between 0 and 100),
  persen_keinginan integer not null default 30 check (persen_keinginan between 0 and 100),
  persen_tabungan integer not null default 20 check (persen_tabungan between 0 and 100),
  ukuran_teks text not null default 'normal' check (ukuran_teks in ('kecil', 'normal', 'besar')),
  onboarding_selesai boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint total_persen_100 check (persen_kebutuhan + persen_keinginan + persen_tabungan = 100)
);

-- 2. WALLETS (Dompet, Kantong/Sub-pos, dan Kartu Kredit)
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nama text not null,
  tipe text not null default 'bank' check (tipe in ('bank', 'ewallet', 'tunai', 'kartu_kredit')),
  parent_id uuid references public.wallets(id) on delete set null,
  saldo_awal bigint not null default 0,
  limit_kredit bigint not null default 0,
  ikon text not null default '💳',
  warna text not null default '#2F7BE5',
  created_at timestamptz not null default now()
);

-- Tambahkan foreign key dompet_default_id setelah tabel wallets dibuat
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_dompet_default_fk'
  ) then
    alter table public.profiles
      add constraint profiles_dompet_default_fk
      foreign key (dompet_default_id) references public.wallets(id) on delete set null;
  end if;
end $$;

-- 3. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nama text not null,
  ikon text not null default '🏷️',
  tipe text not null check (tipe in ('masuk', 'keluar')),
  kelompok text not null default 'kebutuhan' check (kelompok in ('kebutuhan', 'keinginan', 'tabungan', 'pemasukan')),
  created_at timestamptz not null default now()
);

-- 4. GOALS
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nama text not null,
  ikon text not null default '🎯',
  target bigint not null check (target > 0),
  terkumpul bigint not null default 0,
  tanggal_target date,
  created_at timestamptz not null default now()
);

-- 5. TRANSACTIONS (Nominal dalam Rupiah bigint tanpa desimal)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tanggal date not null default current_date,
  tipe text not null check (tipe in ('masuk', 'keluar', 'transfer')),
  nominal bigint not null check (nominal > 0),
  wallet_id uuid not null references public.wallets(id) on delete restrict,
  wallet_tujuan_id uuid references public.wallets(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  judul text not null default '',
  catatan text not null default '',
  sumber text not null default 'manual' check (sumber in ('ai', 'manual', 'automasi')),
  goal_id uuid references public.goals(id) on delete set null,
  lampiran_url text,
  created_at timestamptz not null default now(),
  constraint transactions_transfer_wallets_check check (
    tipe <> 'transfer'
    or (wallet_tujuan_id is not null and wallet_tujuan_id <> wallet_id)
  )
);

-- 6. BUDGETS (Batas bulanan per kategori atau kelompok)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  periode text not null, -- format YYYY-MM
  category_id uuid references public.categories(id) on delete cascade,
  kelompok text check (kelompok in ('kebutuhan', 'keinginan', 'tabungan')),
  batas bigint not null check (batas >= 0),
  created_at timestamptz not null default now()
);

-- 7. ASSETS & INVESTMENTS
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nama text not null,
  jenis text not null check (jenis in ('aset_tetap', 'reksadana', 'saham', 'emas', 'crypto', 'deposito', 'lainnya')),
  nilai_modal bigint not null default 0,
  nilai_kini bigint not null default 0,
  likuid boolean not null default true,
  goal_id uuid references public.goals(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 8. DEBTS (Utang & Piutang)
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pihak text not null,
  arah text not null check (arah in ('utang', 'piutang')),
  total bigint not null check (total > 0),
  sisa bigint not null check (sisa >= 0),
  jatuh_tempo date,
  catatan text not null default '',
  lunas boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. RECURRING RULES (Automasi)
create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nama text not null,
  tipe text not null check (tipe in ('masuk', 'keluar', 'transfer')),
  nominal bigint not null check (nominal > 0),
  wallet_id uuid not null references public.wallets(id) on delete cascade,
  wallet_tujuan_id uuid references public.wallets(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  frekuensi text not null check (frekuensi in ('harian', 'mingguan', 'bulanan')),
  tanggal_berikutnya date not null,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

-- 10. AI MESSAGES & USAGE (Kuota Harian)
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  isi text not null,
  hasil_json jsonb,
  status text not null default 'draf' check (status in ('info', 'draf', 'dikonfirmasi', 'batal')),
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  tanggal date not null default current_date,
  jumlah_pesan integer not null default 0,
  primary key (user_id, tanggal)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_transactions_user_date on public.transactions(user_id, tanggal desc);
create index if not exists idx_wallets_user on public.wallets(user_id);
create index if not exists idx_categories_user on public.categories(user_id);
create index if not exists idx_budgets_user_periode on public.budgets(user_id, periode);
create unique index if not exists uq_budgets_user_periode_category
  on public.budgets(user_id, periode, category_id)
  where category_id is not null;

-- ============================================================================
-- GRANTS (Supabase 2026+: wajib grant eksplisit untuk role authenticated)
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on table public.ai_usage from authenticated;
grant select on table public.ai_usage to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Isolasi Penuh Antar Pengguna
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.goals enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.assets enable row level security;
alter table public.debts enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_usage enable row level security;

create policy "profiles_own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "wallets_own" on public.wallets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "categories_own" on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals_own" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "transactions_own" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "budgets_own" on public.budgets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "assets_own" on public.assets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "debts_own" on public.debts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recurring_own" on public.recurring_rules for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "ai_messages_own" on public.ai_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "ai_usage_select_own" on public.ai_usage for select using (auth.uid() = user_id);

-- Fungsi atomik kuota AI (khusus service_role dari Edge Function)
create or replace function public.consume_ai_quota(
  p_user_id uuid,
  p_tanggal date,
  p_limit integer default 50
)
returns table (allowed boolean, new_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.ai_usage (user_id, tanggal, jumlah_pesan)
  values (p_user_id, p_tanggal, 0)
  on conflict (user_id, tanggal) do nothing;

  update public.ai_usage
  set jumlah_pesan = jumlah_pesan + 1
  where user_id = p_user_id
    and tanggal = p_tanggal
    and jumlah_pesan < p_limit
  returning jumlah_pesan into v_count;

  if found then
    return query select true, v_count;
  else
    select jumlah_pesan into v_count
    from public.ai_usage
    where user_id = p_user_id and tanggal = p_tanggal;

    return query select false, coalesce(v_count, p_limit);
  end if;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, date, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, date, integer) to service_role;

create or replace function public.refund_ai_quota(
  p_user_id uuid,
  p_tanggal date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ai_usage
  set jumlah_pesan = greatest(0, jumlah_pesan - 1)
  where user_id = p_user_id and tanggal = p_tanggal;
end;
$$;

revoke all on function public.refund_ai_quota(uuid, date) from public, anon, authenticated;
grant execute on function public.refund_ai_quota(uuid, date) to service_role;

-- Trigger otomatis updated_at untuk profiles
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- TRIGGER: Otomatis buat Profile + Kategori Default saat user mendaftar
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nama)
  values (new.id, coalesce(new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1)));

  insert into public.categories (user_id, nama, ikon, tipe, kelompok) values
    (new.id, 'Bahan Makanan', '🥕', 'keluar', 'kebutuhan'),
    (new.id, 'Makan & Minum', '🍜', 'keluar', 'kebutuhan'),
    (new.id, 'Transportasi', '🚌', 'keluar', 'kebutuhan'),
    (new.id, 'Biaya Sewa', '🏠', 'keluar', 'kebutuhan'),
    (new.id, 'Listrik & Air', '⚡', 'keluar', 'kebutuhan'),
    (new.id, 'Wifi & Kuota', '🌐', 'keluar', 'kebutuhan'),
    (new.id, 'Kesehatan', '💊', 'keluar', 'kebutuhan'),
    (new.id, 'Kopi & Jajan', '☕', 'keluar', 'keinginan'),
    (new.id, 'Belanja', '🛍️', 'keluar', 'keinginan'),
    (new.id, 'Hiburan', '🎬', 'keluar', 'keinginan'),
    (new.id, 'Tabungan', '🏦', 'keluar', 'tabungan'),
    (new.id, 'Investasi', '📈', 'keluar', 'tabungan'),
    (new.id, 'Pengeluaran Lain-lain', '📦', 'keluar', 'keinginan'),
    (new.id, 'Gaji', '💼', 'masuk', 'pemasukan'),
    (new.id, 'Bonus & Freelance', '✨', 'masuk', 'pemasukan'),
    (new.id, 'Pemasukan Lainnya', '💰', 'masuk', 'pemasukan');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
