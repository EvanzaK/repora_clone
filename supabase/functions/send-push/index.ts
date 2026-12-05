// ============================================================================
// Cashly. - Supabase Edge Function: send-push
// Mengirim Web Push Notification (iPhone PWA iOS 16.4+ & Android) memakai VAPID.
//
// Secrets yang perlu diset di Supabase -> Edge Functions -> Secrets:
//   VAPID_PUBLIC_KEY=...
//   VAPID_PRIVATE_KEY=...
//   VAPID_SUBJECT=mailto:emailmu@example.com
//   CRON_SECRET=...
//   (Opsional) ALLOWED_ORIGINS=https://cashly-rose.vercel.app
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

function buildCorsHeaders(req: Request): { headers: Record<string, string>; originAllowed: boolean } {
  const origin = (req.headers.get('Origin') || '').trim().replace(/\/+$/, '')
  const allowedEnv = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  let allowOrigin = '*'
  let originAllowed = true

  if (allowedEnv.length > 0) {
    const isLocalDev =
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) &&
      Deno.env.get('ALLOW_LOCALHOST_CORS') !== 'false'

    if (!origin || allowedEnv.includes(origin) || isLocalDev) {
      allowOrigin = origin || allowedEnv[0]
      originAllowed = true
    } else {
      allowOrigin = allowedEnv[0]
      originAllowed = false
    }
  } else if (origin) {
    allowOrigin = origin
  }

  return {
    originAllowed,
    headers: {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
    },
  }
}

function getNowWIB(): { todayISO: string; tomorrowISO: string; hhmm: string } {
  const now = new Date()
  const fmtDate = (d: Date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d)
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026'
    const m = parts.find((p) => p.type === 'month')?.value ?? '01'
    const day = parts.find((p) => p.type === 'day')?.value ?? '01'
    return `${y}-${m}-${day}`
  }

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const hh = timeParts.find((p) => p.type === 'hour')?.value ?? '08'
  const mm = timeParts.find((p) => p.type === 'minute')?.value ?? '00'

  const tomorrow = new Date(now.getTime() + 86_400_000)
  return {
    todayISO: fmtDate(now),
    tomorrowISO: fmtDate(tomorrow),
    hhmm: `${hh}:${mm}`,
  }
}

interface SubRow {
  id: string
  user_id: string
  endpoint: string
  p256dh: string
  auth: string
}

async function sendToSubscriptions(
  adminSupabase: ReturnType<typeof createClient>,
  subs: SubRow[],
  payload: { title: string; body: string; url: string; tag: string }
): Promise<{ sent: number; failed: number; removed: number }> {
  let sent = 0
  let failed = 0
  let removed = 0
  const bodyStr = JSON.stringify(payload)

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        bodyStr,
        { TTL: 3600 }
      )
      sent++
    } catch (err: unknown) {
      const statusCode =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0
      if (statusCode === 404 || statusCode === 410) {
        await adminSupabase.from('push_subscriptions').delete().eq('id', sub.id)
        removed++
      } else {
        console.error('Web push gagal ke endpoint:', statusCode, err)
        failed++
      }
    }
  }

  return { sent, failed, removed }
}

Deno.serve(async (req) => {
  const { headers: corsHeaders, originAllowed } = buildCorsHeaders(req)

  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: originAllowed ? 200 : 403, headers: corsHeaders })
  }

  if (!originAllowed) {
    return new Response(JSON.stringify({ error: 'Origin tidak diizinkan' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method tidak diizinkan' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const vapidPublicKey = (Deno.env.get('VAPID_PUBLIC_KEY') ?? '').trim()
    const vapidPrivateKey = (Deno.env.get('VAPID_PRIVATE_KEY') ?? '').trim()
    const vapidSubject = (Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@cashly.app').trim()
    const cronSecret = (Deno.env.get('CRON_SECRET') ?? '').trim()

    if (!vapidPublicKey || !vapidPrivateKey || !supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({
          error: 'VAPID_PUBLIC_KEY atau VAPID_PRIVATE_KEY belum dipasang di Supabase Secrets.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)
    const adminSupabase = createClient(supabaseUrl, supabaseServiceKey)

    // MODE 1: Terjadwal via Cron (header x-cron-secret)
    const incomingCronSecret = (req.headers.get('x-cron-secret') ?? '').trim()
    if (cronSecret && incomingCronSecret && incomingCronSecret === cronSecret) {
      const { todayISO, tomorrowISO, hhmm } = getNowWIB()
      const { data: allSubs, error: allSubsErr } = await adminSupabase
        .from('push_subscriptions')
        .select('id, user_id, endpoint, p256dh, auth')

      if (allSubsErr) {
        console.error('send-push cron select error:', allSubsErr)
        return new Response(
          JSON.stringify({ ok: false, error: `DB error: ${allSubsErr.message}` }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const subsList = (allSubs as SubRow[]) || []
      if (subsList.length === 0) {
        return new Response(JSON.stringify({ ok: true, checkedUsers: 0, sentTotal: 0 }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      const byUser = new Map<string, SubRow[]>()
      for (const s of subsList) {
        const arr = byUser.get(s.user_id) || []
        arr.push(s)
        byUser.set(s.user_id, arr)
      }

      const userIds = Array.from(byUser.keys())
      const [profRes, debtRes, autoRes] = await Promise.all([
        adminSupabase
          .from('profiles')
          .select('id, nama, notif_prefs, last_daily_push_date, last_debt_push_date, last_auto_push_date')
          .in('id', userIds),
        adminSupabase
          .from('debts')
          .select('user_id, pihak, arah, sisa, jatuh_tempo')
          .in('user_id', userIds)
          .eq('lunas', false)
          .lte('jatuh_tempo', tomorrowISO),
        adminSupabase
          .from('recurring_rules')
          .select('user_id, nama, nominal, tanggal_berikutnya')
          .in('user_id', userIds)
          .eq('aktif', true)
          .lte('tanggal_berikutnya', todayISO),
      ])

      let sentTotal = 0
      const profiles = (profRes.data || []) as Array<{
        id: string
        nama: string
        notif_prefs?: {
          pengingatHarian?: boolean
          jamPengingat?: string
          pengingatUtang?: boolean
          pengingatAutomasi?: boolean
        }
        last_daily_push_date?: string | null
        last_debt_push_date?: string | null
        last_auto_push_date?: string | null
      }>

      for (const p of profiles) {
        const userSubs = byUser.get(p.id) || []
        if (userSubs.length === 0) continue
        const prefs = p.notif_prefs || {}

        // 1. Pengingat Catat Harian (sesuai jam WIB yang dipilih user)
        const targetTime = prefs.jamPengingat || '20:00'
        if (prefs.pengingatHarian && hhmm >= targetTime && p.last_daily_push_date !== todayISO) {
          const r = await sendToSubscriptions(adminSupabase, userSubs, {
            title: 'Pengingat Cashly.',
            body: `Halo ${p.nama || 'Pengguna'}, jangan lupa catat pengeluaran hari ini ya!`,
            url: '/ai',
            tag: `cashly-daily-${todayISO}`,
          })
          sentTotal += r.sent
          if (r.sent > 0) {
            await adminSupabase
              .from('profiles')
              .update({ last_daily_push_date: todayISO })
              .eq('id', p.id)
          }
        }

        // 2. Pengingat Jatuh Tempo Utang/Piutang (mulai jam 08:00 WIB)
        if (prefs.pengingatUtang && hhmm >= '08:00' && p.last_debt_push_date !== todayISO) {
          const userDebts = (debtRes.data || []).filter((d) => d.user_id === p.id)
          if (userDebts.length > 0) {
            const first = userDebts[0]
            const r = await sendToSubscriptions(adminSupabase, userSubs, {
              title: 'Jatuh Tempo Utang / Piutang',
              body: `${first.pihak} jatuh tempo ${first.jatuh_tempo}${userDebts.length > 1 ? ` (+${userDebts.length - 1} lainnya)` : ''}.`,
              url: '/utang',
              tag: `cashly-debt-${todayISO}`,
            })
            sentTotal += r.sent
            if (r.sent > 0) {
              await adminSupabase
                .from('profiles')
                .update({ last_debt_push_date: todayISO })
                .eq('id', p.id)
            }
          }
        }

        // 3. Pengingat Jadwal Automasi (mulai jam 08:00 WIB)
        if (prefs.pengingatAutomasi && hhmm >= '08:00' && p.last_auto_push_date !== todayISO) {
          const userRules = (autoRes.data || []).filter((a) => a.user_id === p.id)
          if (userRules.length > 0) {
            const first = userRules[0]
            const r = await sendToSubscriptions(adminSupabase, userSubs, {
              title: 'Jadwal Automasi Hari Ini',
              body: `"${first.nama}" sudah waktunya dicatat${userRules.length > 1 ? ` (+${userRules.length - 1} jadwal lain)` : ''}.`,
              url: '/automasi',
              tag: `cashly-auto-${todayISO}`,
            })
            sentTotal += r.sent
            if (r.sent > 0) {
              await adminSupabase
                .from('profiles')
                .update({ last_auto_push_date: todayISO })
                .eq('id', p.id)
            }
          }
        }
      }

      return new Response(
        JSON.stringify({ ok: true, todayISO, hhmm, checkedUsers: profiles.length, sentTotal }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // MODE 2: Uji Coba Push dari Pengguna yang Login (Bearer JWT)
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const token = authHeader.slice(7).trim()
    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const {
      data: { user },
      error: authErr,
    } = await userSupabase.auth.getUser(token)

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Sesi tidak valid' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let reqBody: {
      mode?: string
      subscription?: { endpoint?: string; p256dh?: string; auth?: string; deviceLabel?: string }
    } = {}
    try {
      reqBody = await req.json()
    } catch {
      // optional body
    }

    // Jika klien mengirim subscription aktif perangkat ini, simpan/sinkronkan dulu via userSupabase
    if (
      reqBody.subscription?.endpoint &&
      reqBody.subscription?.p256dh &&
      reqBody.subscription?.auth
    ) {
      await userSupabase.from('push_subscriptions').upsert(
        {
          user_id: user.id,
          endpoint: reqBody.subscription.endpoint,
          p256dh: reqBody.subscription.p256dh,
          auth: reqBody.subscription.auth,
          device_label: reqBody.subscription.deviceLabel || 'Perangkat Web',
        },
        { onConflict: 'endpoint' }
      )
    }

    // Baca daftar perangkat memakai userSupabase (izin authenticated + RLS)
    const { data: userSubs, error: userSubsErr } = await userSupabase
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .eq('user_id', user.id)

    if (userSubsErr) {
      console.error('send-push userSubsErr:', userSubsErr)
      return new Response(
        JSON.stringify({ error: `Gagal membaca push_subscriptions: ${userSubsErr.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let subs = (userSubs as SubRow[]) || []
    if (
      subs.length === 0 &&
      reqBody.subscription?.endpoint &&
      reqBody.subscription?.p256dh &&
      reqBody.subscription?.auth
    ) {
      subs = [
        {
          id: 'direct',
          user_id: user.id,
          endpoint: reqBody.subscription.endpoint,
          p256dh: reqBody.subscription.p256dh,
          auth: reqBody.subscription.auth,
        },
      ]
    }

    if (subs.length === 0) {
      return new Response(
        JSON.stringify({
          error: 'Belum ada perangkat terdaftar. Klik Aktifkan Notifikasi Push terlebih dahulu.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const result = await sendToSubscriptions(userSupabase, subs, {
      title: 'Cashly.',
      body: 'Notifikasi push aktif! Pengingat Cashly akan muncul di Lock Screen dengan suara perangkatmu.',
      url: '/profil',
      tag: 'cashly-test',
    })

    return new Response(JSON.stringify({ ok: true, ...result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('send-push error:', err)
    return new Response(JSON.stringify({ error: 'Gagal memproses pengiriman notifikasi push.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
