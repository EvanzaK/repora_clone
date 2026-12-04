-- ============================================================================
-- Cashly. — Perbaikan Izin Role `authenticated` (Supabase 2026+)
-- Jalankan 1x di Supabase SQL Editor -> New query -> Run
-- Aman: hanya memberi izin ke user yang sudah login (`authenticated`),
-- dan tetap dibatasi ketat oleh Row Level Security (`auth.uid() = user_id`).
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete
  on all tables in schema public
  to authenticated;

grant usage, select
  on all sequences in schema public
  to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- Pastikan kategori bawaan ada untuk akun yang sudah terlanjur mendaftar
insert into public.categories (user_id, nama, ikon, tipe, kelompok)
select u.id, c.nama, c.ikon, c.tipe, c.kelompok
from auth.users u
cross join (
  values
    ('Bahan Makanan', '🥕', 'keluar', 'kebutuhan'),
    ('Makan & Minum', '🍜', 'keluar', 'kebutuhan'),
    ('Transportasi', '🚌', 'keluar', 'kebutuhan'),
    ('Biaya Sewa', '🏠', 'keluar', 'kebutuhan'),
    ('Listrik & Air', '⚡', 'keluar', 'kebutuhan'),
    ('Wifi & Kuota', '🌐', 'keluar', 'kebutuhan'),
    ('Kesehatan', '💊', 'keluar', 'kebutuhan'),
    ('Kopi & Jajan', '☕', 'keluar', 'keinginan'),
    ('Belanja', '🛍️', 'keluar', 'keinginan'),
    ('Hiburan', '🎬', 'keluar', 'keinginan'),
    ('Tabungan', '🏦', 'keluar', 'tabungan'),
    ('Investasi', '📈', 'keluar', 'tabungan'),
    ('Gaji', '💼', 'masuk', 'pemasukan'),
    ('Bonus & Freelance', '✨', 'masuk', 'pemasukan'),
    ('Pemasukan Lainnya', '💰', 'masuk', 'pemasukan')
) as c(nama, ikon, tipe, kelompok)
where not exists (
  select 1 from public.categories existing
  where existing.user_id = u.id and existing.nama = c.nama
);
