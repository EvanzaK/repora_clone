-- ============================================================================
-- Cashly. - Jadwal Otomatis Web Push (Supabase pg_cron + pg_net) (Migration 006)
--
-- SEBELUM MENJALANKAN:
--   1. Di Supabase Dashboard -> Database -> Extensions, pastikan `pg_cron` dan `pg_net` aktif.
--   2. Ganti `GANTI_DENGAN_PROJECT_URL` dengan URL Supabase kamu (mis. https://psfqvfoisvedduazzzii.supabase.co)
--   3. Ganti `GANTI_DENGAN_CRON_SECRET` dengan nilai secret CRON_SECRET yang kamu pasang di Edge Functions Secrets.
--   4. Jalankan 1x di Supabase SQL Editor -> New query -> Run.
-- ============================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Hapus jadwal lama jika pernah dibuat agar tidak duplikat
select cron.unschedule(jobid)
from cron.job
where jobname = 'cashly-push-scheduler';

-- Jadwalkan Edge Function `send-push` setiap 15 menit (otomatis cek jam WIB, jatuh tempo utang, dan automasi)
select cron.schedule(
  'cashly-push-scheduler',
  '*/15 * * * *',
  $$
  select
    net.http_post(
      url := 'GANTI_DENGAN_PROJECT_URL/functions/v1/send-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', 'GANTI_DENGAN_CRON_SECRET'
      ),
      body := '{"mode":"scheduled"}'::jsonb
    ) as request_id;
  $$
);
