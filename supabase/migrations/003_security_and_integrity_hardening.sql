-- ============================================================================
-- Cashly. - Penguatan Keamanan & Integritas Database (Migration 003)
-- Jalankan 1x di Supabase SQL Editor -> New query -> Run
-- Mencakup:
--   1. Mengunci tabel ai_usage agar user tidak bisa me-reset kuota harian sendiri
--   2. Fungsi atomik consume_ai_quota khusus service_role (anti race condition)
--   3. Constraint UNIQUE pada budgets (mencegah duplikasi kategori & periode)
--   4. Constraint CHECK pada transactions transfer (mencegah transfer ke dompet sama)
--   5. Trigger otomatis pembaruan kolom profiles.updated_at
-- ============================================================================

-- 1. KUNCI TABEL ai_usage (authenticated hanya boleh SELECT milik sendiri)
revoke insert, update, delete on table public.ai_usage from authenticated;
grant select on table public.ai_usage to authenticated;

drop policy if exists "ai_usage_own" on public.ai_usage;
drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own"
  on public.ai_usage
  for select
  using (auth.uid() = user_id);

-- 2. FUNGSI ATOMIK KUOTA AI (hanya bisa dipanggil service_role dari Edge Function)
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

-- Fungsi rollback kuota jika provider AI gagal merespons (5xx)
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

-- 3. CEGAH DUPLIKASI BUDGET PER (user_id, periode, category_id)
delete from public.budgets b
using public.budgets newer
where b.user_id = newer.user_id
  and b.periode = newer.periode
  and b.category_id is not null
  and b.category_id = newer.category_id
  and (
    b.created_at < newer.created_at
    or (b.created_at = newer.created_at and b.id < newer.id)
  );

create unique index if not exists uq_budgets_user_periode_category
  on public.budgets (user_id, periode, category_id)
  where category_id is not null;

-- 4. CEGAH TRANSFER KE DOMPET YANG SAMA / TANPA DOMPET TUJUAN
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'transactions_transfer_wallets_check'
  ) then
    alter table public.transactions
      add constraint transactions_transfer_wallets_check
      check (
        tipe <> 'transfer'
        or (wallet_tujuan_id is not null and wallet_tujuan_id <> wallet_id)
      ) not valid;
  end if;
end $$;

-- 5. TRIGGER OTOMATIS updated_at PADA PROFILES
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
