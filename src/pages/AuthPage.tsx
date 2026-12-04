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

  const inputClass =
    'w-full h-[48px] pl-11 pr-4 rounded-[13px] border border-[#D8E1EE] bg-[#F5F7FB] text-[15px] text-[#1E293B] placeholder:text-[#94A0B4] focus:border-[#1B56C1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B56C1]/15 transition-colors'

  return (
    <main
      className="relative min-h-[100dvh] overflow-hidden bg-[#F5F8FF] flex flex-col items-center justify-center px-5 py-10"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 2.5rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 2.5rem)',
      }}
    >
      {/* Soft calm curved backdrop matching brand reference */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        className="pointer-events-none select-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="cashlyAuthBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F7FAFF" />
            <stop offset="55%" stopColor="#F4F8FF" />
            <stop offset="100%" stopColor="#EDF3FF" />
          </linearGradient>
          <linearGradient id="cashlyWaveTop" x1="15%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#E4EEFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#DCE8FF" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="cashlyWaveBottom" x1="0%" y1="15%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#E1ECFF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#EAF2FF" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <rect width="1000" height="1000" fill="url(#cashlyAuthBg)" />
        <path
          d="M 280 0 C 370 190, 560 275, 760 225 C 885 195, 955 110, 1000 0 Z"
          fill="url(#cashlyWaveTop)"
        />
        <path
          d="M 0 705 C 145 735, 255 835, 325 1000 L 0 1000 Z"
          fill="url(#cashlyWaveBottom)"
        />
      </svg>

      <div className="relative z-10 w-full max-w-[408px] flex flex-col items-center">
        {/* Brand lockup */}
        <header className="flex items-center justify-center gap-3 mb-9">
          <span
            className="w-11 h-11 rounded-[14px] bg-[#1B56C1] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span className="text-[25px] font-bold leading-none text-white tracking-tight select-none">
              C
            </span>
          </span>
          <span className="text-[31px] leading-none font-bold tracking-[-0.025em] text-[#1B56C1]">
            Cashly.
          </span>
        </header>

        {/* Auth card */}
        <section className="w-full bg-white rounded-[24px] p-6 sm:p-7 border border-[#E8EFF9] shadow-[0_14px_38px_-12px_rgba(27,86,193,0.10)]">
          {!passwordRecovery && tab !== 'forgot' && (
            <div
              role="tablist"
              aria-label="Mode autentikasi"
              className="grid grid-cols-2 rounded-[16px] bg-[#F4F7FC] border border-[#E5ECF7] p-0 mb-6 overflow-hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                onClick={() => {
                  setTab('login')
                  setError('')
                  setInfo('')
                }}
                className={`min-h-[46px] rounded-[15px] text-[15px] font-semibold transition-all ${
                  tab === 'login'
                    ? 'bg-[#1B56C1] text-white'
                    : 'bg-transparent text-[#1B56C1] hover:text-[#14439B]'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => {
                  setTab('register')
                  setError('')
                  setInfo('')
                }}
                className={`min-h-[46px] rounded-[15px] text-[15px] font-semibold transition-all ${
                  tab === 'register'
                    ? 'bg-[#1B56C1] text-white'
                    : 'bg-transparent text-[#1B56C1] hover:text-[#14439B]'
                }`}
              >
                Daftar Baru
              </button>
            </div>
          )}

          {passwordRecovery && (
            <div className="mb-5">
              <h1 className="text-lg font-bold text-[#1E293B]">Buat Password Baru</h1>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Masukkan password baru minimal 6 karakter untuk melanjutkan ke dashboard Cashly.
              </p>
            </div>
          )}

          {!passwordRecovery && tab === 'forgot' && (
            <div className="mb-5">
              <h1 className="text-lg font-bold text-[#1E293B]">Reset Password</h1>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Masukkan email terdaftar agar kami bisa mengirim tautan untuk mengatur password baru.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {passwordRecovery ? (
              <>
                <div>
                  <label
                    htmlFor="auth-new-password"
                    className="block text-[15px] font-semibold text-[#1E293B] mb-2"
                  >
                    Password Baru
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-[18px] h-[18px] stroke-[1.75] text-[#5B667A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-new-password"
                      type="password"
                      required
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-[15px] font-semibold text-[#1E293B] mb-2"
                  >
                    Ulangi Password Baru
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-[18px] h-[18px] stroke-[1.75] text-[#5B667A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-confirm-password"
                      type="password"
                      required
                      placeholder="Ketik ulang password baru"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={inputClass}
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
                      className="block text-[15px] font-semibold text-[#1E293B] mb-2"
                    >
                      Nama Panggilan
                    </label>
                    <div className="relative">
                      <UserIcon
                        className="w-[18px] h-[18px] stroke-[1.75] text-[#5B667A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-nama"
                        type="text"
                        required
                        placeholder="Nama panggilanmu"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-[15px] font-semibold text-[#1E293B] mb-2"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-[18px] h-[18px] stroke-[1.75] text-[#5B667A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      placeholder="email@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                {tab !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        htmlFor="auth-password"
                        className="block text-[15px] font-semibold text-[#1E293B]"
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
                          className="text-[13.5px] font-semibold text-[#1B56C1] hover:text-[#13429A] hover:underline"
                        >
                          Lupa password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock
                        className="w-[18px] h-[18px] stroke-[1.75] text-[#5B667A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-password"
                        type="password"
                        required
                        placeholder="Minimal 6 karakter"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-[13px] bg-red-50 border border-red-200 text-xs text-cashly-expense font-semibold"
              >
                {error}
              </div>
            )}
            {info && (
              <div
                role="status"
                className="p-3 rounded-[13px] bg-emerald-50 border border-emerald-200 text-xs text-cashly-income font-semibold"
              >
                {info}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[50px] rounded-[14px] bg-[#1B56C1] hover:bg-[#1546A0] active:bg-[#123D8C] text-white font-semibold text-[15.5px] tracking-[-0.01em] transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Memproses...'
                  : passwordRecovery
                    ? 'Simpan Password Baru'
                    : tab === 'login'
                      ? 'Masuk ke Cashly.'
                      : tab === 'register'
                        ? 'Daftar ke Cashly.'
                        : 'Kirim Link Reset Password'}
              </button>
            </div>

            {!passwordRecovery && tab === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setTab('login')
                  setError('')
                  setInfo('')
                }}
                className="w-full h-[46px] rounded-[14px] bg-[#F3F6FC] hover:bg-[#E8EFFB] border border-[#E5ECF7] text-sm font-semibold text-[#1B56C1] transition-colors"
              >
                Kembali ke Halaman Masuk
              </button>
            )}
          </form>

          {mode === 'local' && !passwordRecovery && (
            <div className="mt-5 pt-4 border-t border-[#E7EEF8]">
              <button
                type="button"
                onClick={() => signIn('kepin@cashly.app', 'preview')}
                className="w-full min-h-[44px] rounded-[13px] bg-[#F3F6FC] hover:bg-[#E8EFFB] border border-[#DCE6F5] text-[#1B56C1] font-semibold text-xs transition-colors"
              >
                Buka Mode Lokal (dengan Data Contoh)
              </button>
              <p className="text-[11px] text-[#64748B] text-center mt-2">
                Supabase belum terhubung. Kamu tetap bisa menguji seluruh alur secara lokal di browser.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
