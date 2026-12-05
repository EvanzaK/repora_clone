// ============================================================================
// Cashly. - Supabase Edge Function: delete-account
// Menghapus akun pengguna secara permanen memakai SUPABASE_SERVICE_ROLE_KEY
// setelah memverifikasi JWT sesi dan teks konfirmasi "HAPUS".
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
    },
  }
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
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const token = authHeader.slice(7).trim()
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(JSON.stringify({ error: 'Konfigurasi server belum lengkap' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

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

    let body: Record<string, unknown> = {}
    try {
      body = (await req.json()) as Record<string, unknown>
    } catch {
      return new Response(JSON.stringify({ error: 'Format JSON tidak valid' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (String(body.confirmText || '').trim().toUpperCase() !== 'HAPUS') {
      return new Response(
        JSON.stringify({ error: 'Ketik HAPUS untuk mengonfirmasi penghapusan akun.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const adminSupabase = createClient(supabaseUrl, supabaseServiceKey)
    const { error: delErr } = await adminSupabase.auth.admin.deleteUser(user.id)
    if (delErr) {
      console.error('delete-account error:', delErr)
      return new Response(JSON.stringify({ error: 'Gagal menghapus akun. Coba lagi.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ deleted: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('delete-account fatal:', err)
    return new Response(JSON.stringify({ error: 'Terjadi kesalahan server.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
