-- ============================================================================
-- Rupera - Kategori Bawaan "Pengeluaran Lain-lain" (Migration 007)
-- Opsional: frontend juga otomatis menambahkan kategori ini untuk akun lama.
-- ============================================================================

insert into public.categories (user_id, nama, ikon, tipe, kelompok)
select u.id, 'Pengeluaran Lain-lain', '📦', 'keluar', 'keinginan'
from auth.users u
where not exists (
  select 1 from public.categories existing
  where existing.user_id = u.id
    and existing.tipe = 'keluar'
    and lower(existing.nama) like '%lain%'
);
