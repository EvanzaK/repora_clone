import React, { useState } from 'react'
import { Delete, ShieldCheck } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'

export const PinLockScreen: React.FC = () => {
  const { profile, verifyAppPin, signOut } = useCashly()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const handleDigit = async (digit: string) => {
    if (checking || pin.length >= 6) return
    setError('')
    const next = pin + digit
    setPin(next)
    if (next.length === 4 || next.length === 6) {
      setChecking(true)
      const ok = await verifyAppPin(next)
      setChecking(false)
      if (!ok && next.length === 6) {
        setError('PIN salah. Coba lagi.')
        setPin('')
      }
    }
  }

  const handleSubmit = async () => {
    if (pin.length < 4 || checking) return
    setChecking(true)
    const ok = await verifyAppPin(pin)
    setChecking(false)
    if (!ok) {
      setError('PIN salah. Coba lagi.')
      setPin('')
    }
  }

  return (
    <main className="min-h-[100dvh] bg-cashly-bg flex flex-col items-center justify-center px-4 py-8">
      <section className="w-full max-w-sm bg-white rounded-2xl border border-cashly-border p-6 space-y-5 text-center">
        <div className="space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-primary-900 text-white flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-primary-900">Kunci Aplikasi Cashly.</h1>
          <p className="text-xs text-cashly-muted">
            Masukkan PIN untuk membuka akun {profile.nama}.
          </p>
        </div>

        {/* PIN Dots */}
        <div className="flex items-center justify-center gap-3 py-1" aria-label={`PIN terisi ${pin.length} digit`}>
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                idx < pin.length
                  ? 'bg-primary-500 border-primary-500'
                  : idx < 4
                    ? 'bg-cashly-bg border-primary-300'
                    : 'bg-cashly-bg border-cashly-border'
              }`}
            />
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
          >
            {error}
          </div>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="min-h-[52px] rounded-xl bg-cashly-bg border border-cashly-border font-num text-lg font-bold text-primary-900 hover:bg-primary-50 active:bg-primary-100"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPin('')
              setError('')
            }}
            className="min-h-[52px] rounded-xl bg-cashly-bg border border-cashly-border text-xs font-semibold text-cashly-muted hover:text-primary-900"
          >
            Ulang
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[52px] rounded-xl bg-cashly-bg border border-cashly-border font-num text-lg font-bold text-primary-900 hover:bg-primary-50 active:bg-primary-100"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setPin((p) => p.slice(0, -1))
              setError('')
            }}
            aria-label="Hapus 1 digit PIN"
            className="min-h-[52px] rounded-xl bg-cashly-bg border border-cashly-border flex items-center justify-center text-primary-900 hover:bg-primary-50"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          disabled={pin.length < 4 || checking}
          onClick={handleSubmit}
          className="w-full min-h-[46px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold disabled:opacity-40"
        >
          {checking ? 'Memeriksa...' : 'Buka Cashly.'}
        </button>

        <button
          type="button"
          onClick={() => signOut()}
          className="w-full min-h-[40px] text-xs font-semibold text-cashly-muted hover:text-cashly-expense"
        >
          Lupa PIN? Keluar &amp; Masuk Ulang
        </button>
      </section>
    </main>
  )
}
