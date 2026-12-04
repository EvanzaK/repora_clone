import React, { useState } from 'react'
import { Lock, Mail, User as UserIcon } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'

export const AuthPage: React.FC = () => {
  const { mode, passwordRecovery, signIn, signUp, resetPassword, updatePassword } = useCashly()
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (passwordRecovery) {
      if (password.length < 6) {
        setError('Password baru minimal 6 karakter.')
        return
      }
      if (password !== confirmPassword) {
        setError('Konfirmasi password tidak cocok.')
        return
      }
      setSubmitting(true)
      try {
        const res = await updatePassword(password)
        if (res.error) setError(res.error)
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (!email.trim()) {
      setError('Masukkan alamat email terlebih dahulu.')
      return
    }

    if (tab === 'forgot') {
      setSubmitting(true)
      try {
        const res = await resetPassword(email.trim())
        if (res.error) {
          setError(res.error)
        } else {
          setInfo('Link reset password sudah dikirim. Cek kotak masuk atau folder spam emailmu.')
        }
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (password.length < 6) {
      setError('Password minimal 6 karakter.')
      return
    }

    setSubmitting(true)
    try {
      if (tab === 'login') {
        const res = await signIn(email.trim(), password)
        if (res.error) setError(res.error)
      } else {
        const res = await signUp(email.trim(), password, nama.trim() || 'Pengguna')
        if (res.error) {
          setError(res.error)
        } else if (mode === 'supabase') {
          setInfo('Pendaftaran berhasil. Cek email kamu untuk verifikasi lalu masuk.')
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-cashly-bg flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        {/* Identity hero anchor */}
        <section className="navy-ledger rounded-2xl p-6 text-white">
          <div className="flex items-center gap-2.5 mb-4">
            <span
              className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center font-bold text-lg"
              aria-hidden="true"
            >
              C
            </span>
            <span className="text-2xl font-bold tracking-tight">
              Cashly<span className="text-primary-300">.</span>
            </span>
          </div>
          <h1 className="text-xl font-bold leading-snug mb-1.5">
            {passwordRecovery
              ? 'Buat password baru untuk akunmu.'
              : 'Catat keuangan semudah kirim chat.'}
          </h1>
          <p className="text-xs text-primary-100 leading-relaxed">
            {passwordRecovery
              ? 'Masukkan password baru minimal 6 karakter untuk melanjutkan ke dashboard Cashly.'
              : 'Ketik aktivitas belanjamu sehari-hari. Cashly merapikan draf catatan, saldo dompet, dan batas budget harianmu setelah kamu mengonfirmasinya.'}
          </p>
        </section>

        {/* Flat grounded auth card */}
        <section className="bg-white rounded-2xl p-6 border border-cashly-border">
          {!passwordRecovery && tab !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1.5 bg-cashly-bg p-1 rounded-xl border border-cashly-border mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('login')
                  setError('')
                  setInfo('')
                }}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  tab === 'login'
                    ? 'bg-white text-primary-900 border border-cashly-border'
                    : 'text-cashly-muted hover:text-primary-900'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register')
                  setError('')
                  setInfo('')
                }}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  tab === 'register'
                    ? 'bg-white text-primary-900 border border-cashly-border'
                    : 'text-cashly-muted hover:text-primary-900'
                }`}
              >
                Daftar Baru
              </button>
            </div>
          )}

          {!passwordRecovery && tab === 'forgot' && (
            <div className="mb-4">
              <h2 className="text-base font-bold text-primary-900">Reset Password</h2>
              <p className="text-xs text-cashly-muted mt-1">
                Masukkan email terdaftar agar kami bisa mengirim tautan untuk mengatur password baru.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {passwordRecovery ? (
              <>
                <div>
                  <label
                    htmlFor="auth-new-password"
                    className="block text-xs font-semibold text-cashly-muted mb-1"
                  >
                    Password baru
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-cashly-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-new-password"
                      type="password"
                      required
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-xs font-semibold text-cashly-muted mb-1"
                  >
                    Ulangi password baru
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-cashly-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-confirm-password"
                      type="password"
                      required
                      placeholder="Ketik ulang password baru"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                {tab === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-nama"
                      className="block text-xs font-semibold text-cashly-muted mb-1"
                    >
                      Nama panggilan
                    </label>
                    <div className="relative">
                      <UserIcon
                        className="w-4 h-4 text-cashly-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-nama"
                        type="text"
                        required
                        placeholder="Nama panggilanmu"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-cashly-muted mb-1"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-cashly-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      placeholder="email@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
                    />
                  </div>
                </div>

                {tab !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-cashly-muted"
                      >
                        Password
                      </label>
                      {tab === 'login' && mode === 'supabase' && (
                        <button
                          type="button"
                          onClick={() => {
                            setTab('forgot')
                            setError('')
                            setInfo('')
                          }}
                          className="text-xs font-semibold text-primary-500 hover:underline py-1"
                        >
                          Lupa password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-cashly-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        type="password"
                        required
                        placeholder="Minimal 6 karakter"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-cashly-expense font-semibold"
              >
                {error}
              </div>
            )}
            {info && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-cashly-income font-semibold"
              >
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 active:bg-primary-700 text-white font-semibold text-sm transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Memproses...'
                : passwordRecovery
                  ? 'Simpan Password Baru'
                  : tab === 'login'
                    ? 'Masuk ke Cashly.'
                    : tab === 'register'
                      ? 'Buat Akun Baru'
                      : 'Kirim Link Reset Password'}
            </button>

            {!passwordRecovery && tab === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setTab('login')
                  setError('')
                  setInfo('')
                }}
                className="w-full min-h-[44px] rounded-xl bg-cashly-bg border border-cashly-border text-xs font-semibold text-primary-900"
              >
                Kembali ke Halaman Masuk
              </button>
            )}
          </form>

          {mode === 'local' && !passwordRecovery && (
            <div className="mt-5 pt-4 border-t border-cashly-border">
              <button
                type="button"
                onClick={() => signIn('kepin@cashly.app', 'preview')}
                className="w-full min-h-[44px] rounded-xl bg-primary-50 hover:bg-primary-100 border border-primary-200 text-primary-700 font-semibold text-xs transition-colors"
              >
                Buka Mode Lokal (dengan Data Contoh)
              </button>
              <p className="text-[11px] text-cashly-muted text-center mt-2">
                Supabase belum terhubung. Kamu tetap bisa menguji seluruh alur secara lokal di browser.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
