import React, { useState } from 'react'
import { Download, Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { AuthCornerWaves, CashlyLeafBadge } from '../components/BrandMark'
import { usePwaInstall } from '../lib/pwaInstall'

export const AuthPage: React.FC = () => {
  const { mode, passwordRecovery, signIn, signUp, resetPassword, updatePassword } = useCashly()
  const { canInstall, promptInstall } = usePwaInstall()
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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

  const inputClass =
    'w-full h-[50px] pl-11 pr-4 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] text-[14.5px] text-cashly-ink placeholder:text-[#94A3B8] focus:border-primary-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-700/15 transition-colors'

  return (
    <main
      className="relative min-h-[100dvh] overflow-hidden bg-white flex flex-col items-center justify-center px-6 py-10"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 2.5rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2.5rem)',
      }}
    >
      <AuthCornerWaves />

      <div className="relative z-10 w-full max-w-[380px] flex flex-col items-center">
        {/* Brand Emblem & Heading */}
        <header className="flex flex-col items-center text-center mb-9">
          <CashlyLeafBadge size="lg" className="mb-4" />
          <h1 className="font-heading text-[30px] leading-tight font-bold tracking-[-0.02em] text-cashly-ink">
            Rupera
          </h1>
          <p className="text-[13.5px] text-cashly-muted mt-1.5">
            {passwordRecovery
              ? 'Buat password baru untuk akunmu'
              : tab === 'forgot'
                ? 'Reset password lewat tautan email'
                : tab === 'register'
                  ? 'Buat akun baru untuk mulai mencatat'
                  : 'Kelola keuangan lebih mudah'}
          </p>
        </header>

        {/* Form Container */}
        <section className="w-full">
          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {passwordRecovery ? (
              <>
                <div className="relative">
                  <label htmlFor="auth-new-password" className="sr-only">
                    Password Baru
                  </label>
                  <Lock
                    className="w-[18px] h-[18px] text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-new-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Password baru (min. 6 karakter)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-cashly-ink"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="relative">
                  <label htmlFor="auth-confirm-password" className="sr-only">
                    Ulangi Password Baru
                  </label>
                  <Lock
                    className="w-[18px] h-[18px] text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Ulangi password baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </>
            ) : (
              <>
                {tab === 'register' && (
                  <div className="relative">
                    <label htmlFor="auth-nama" className="sr-only">
                      Nama Panggilan
                    </label>
                    <UserIcon
                      className="w-[18px] h-[18px] text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-nama"
                      type="text"
                      required
                      placeholder="Nama panggilan"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}

                <div className="relative">
                  <label htmlFor="auth-email" className="sr-only">
                    Email
                  </label>
                  <Mail
                    className="w-[18px] h-[18px] text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>

                {tab !== 'forgot' && (
                  <div className="space-y-1.5">
                    <div className="relative">
                      <label htmlFor="auth-password" className="sr-only">
                        Password
                      </label>
                      <Lock
                        className="w-[18px] h-[18px] text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-cashly-ink"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {tab === 'login' && mode === 'supabase' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setTab('forgot')
                            setError('')
                            setInfo('')
                          }}
                          className="text-xs font-semibold text-primary-700 hover:text-primary-900 hover:underline py-1"
                        >
                          Lupa password?
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-[14px] bg-red-50 border border-red-200 text-xs text-cashly-expense font-semibold"
              >
                {error}
              </div>
            )}
            {info && (
              <div
                role="status"
                className="p-3 rounded-[14px] bg-primary-50 border border-primary-200 text-xs text-primary-700 font-semibold"
              >
                {info}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[52px] rounded-[14px] emerald-cta text-white font-heading font-semibold text-[15px] tracking-[-0.01em] transition-all disabled:opacity-50"
              >
                {submitting
                  ? 'Memproses...'
                  : passwordRecovery
                    ? 'Simpan Password Baru'
                    : tab === 'login'
                      ? 'Masuk'
                      : tab === 'register'
                        ? 'Daftar Sekarang'
                        : 'Kirim Link Reset'}
              </button>
            </div>
          </form>

          {/* Two-tone bottom highlight link matching FigCraft 01 - Login v2 */}
          {!passwordRecovery && (
            <div className="mt-6 text-center text-[13px]">
              {tab === 'login' ? (
                <p className="text-cashly-muted">
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('register')
                      setError('')
                      setInfo('')
                    }}
                    className="font-heading font-bold text-primary-700 hover:text-primary-900 hover:underline"
                  >
                    Daftar
                  </button>
                </p>
              ) : (
                <p className="text-cashly-muted">
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('login')
                      setError('')
                      setInfo('')
                    }}
                    className="font-heading font-bold text-primary-700 hover:text-primary-900 hover:underline"
                  >
                    Masuk
                  </button>
                </p>
              )}
            </div>
          )}

          {canInstall && !passwordRecovery && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => {
                  promptInstall().catch(() => {})
                }}
                className="w-full h-[46px] rounded-[14px] bg-[#F8FAFC] hover:bg-[#EEF6F3] border border-[#DCE5E2] text-primary-800 font-heading font-semibold text-[13px] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-primary-700" aria-hidden="true" />
                <span>Pasang Aplikasi Rupera di HP</span>
              </button>
            </div>
          )}

          {mode === 'local' && !passwordRecovery && (
            <div className="mt-7 pt-5 border-t border-[#EDF2F5]">
              <button
                type="button"
                onClick={() => signIn('kepin@cashly.app', 'preview')}
                className="w-full min-h-[46px] rounded-[14px] bg-primary-100 hover:bg-primary-200/70 text-primary-700 font-heading font-semibold text-xs transition-colors"
              >
                Buka Mode Lokal (dengan Data Contoh)
              </button>
              <p className="text-[11px] text-cashly-muted text-center mt-2">
                Supabase belum terhubung. Kamu bisa langsung melihat seluruh tampilan secara lokal.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
