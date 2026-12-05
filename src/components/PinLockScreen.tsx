import React, { useCallback, useEffect, useState } from 'react'
import { Delete, ShieldCheck } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { Modal } from './Modal'

export const PinLockScreen: React.FC = () => {
  const { verifyAppPin, signOut } = useCashly()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const handleDigit = useCallback(
    async (digit: string) => {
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
    },
    [checking, pin, verifyAppPin]
  )

  const handleBackspace = useCallback(() => {
    if (checking) return
    setPin((p) => p.slice(0, -1))
    setError('')
  }, [checking])

  useEffect(() => {
    if (forgotOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault()
        void handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [forgotOpen, handleDigit, handleBackspace])

  const handleConfirmForgot = async () => {
    setSigningOut(true)
    try {
      await signOut()
      setForgotOpen(false)
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="min-h-[100dvh] bg-cashly-bg flex flex-col items-center">
      <div className="w-full max-w-sm flex-1 flex flex-col justify-between px-6 pt-[calc(env(safe-area-inset-top,0px)+2.75rem)] pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
        {/* Top & Middle Section: Heading, Lock Emblem, PIN Dots, Lupa PIN? */}
        <section className="flex flex-col items-center text-center pt-4">
          <h1 className="text-xl font-bold tracking-tight text-primary-900">Masukkan PIN</h1>

          <div
            className="mt-7 mb-8 w-20 h-20 rounded-full bg-primary-100/80 border border-primary-200/70 flex items-center justify-center"
            aria-hidden="true"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary-900 text-white flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>

          {/* 6 PIN Dots */}
          <div
            className="flex items-center justify-center gap-4"
            aria-label={`PIN terisi ${pin.length} digit`}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full border-[1.5px] transition-all ${
                  idx < pin.length
                    ? 'bg-primary-500 border-primary-500 scale-105'
                    : 'bg-transparent border-[#94A3B8]'
                }`}
              />
            ))}
          </div>

          {/* Reserved Error / Status Slot */}
          <div className="min-h-[24px] mt-3 flex items-center justify-center">
            {error ? (
              <p role="alert" className="text-xs font-semibold text-cashly-expense">
                {error}
              </p>
            ) : checking ? (
              <p role="status" className="text-xs font-medium text-cashly-muted">
                Memeriksa...
              </p>
            ) : null}
          </div>

          {/* Lupa PIN? placed cleanly below dots (matching reference layout) */}
          <button
            type="button"
            onClick={() => setForgotOpen(true)}
            className="mt-2 min-h-[40px] px-5 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-primary-500 hover:bg-primary-50 active:bg-primary-100 shadow-[0_4px_14px_rgba(15,39,71,0.06)] transition-colors"
          >
            Lupa PIN?
          </button>
        </section>

        {/* Bottom Section: Clean Borderless Numeric Keypad (Zero Text Below) */}
        <section
          aria-label="Papan angka PIN"
          className="w-full max-w-[304px] mx-auto pt-6"
        >
          <div className="grid grid-cols-3 gap-x-4 gap-y-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                disabled={checking}
                onClick={() => void handleDigit(d)}
                className="min-h-[58px] rounded-2xl font-num text-[24px] font-semibold text-primary-900 hover:bg-primary-100/60 active:bg-primary-100 flex items-center justify-center transition-colors disabled:opacity-50"
              >
                {d}
              </button>
            ))}

            <div aria-hidden="true" />

            <button
              type="button"
              disabled={checking}
              onClick={() => void handleDigit('0')}
              className="min-h-[58px] rounded-2xl font-num text-[24px] font-semibold text-primary-900 hover:bg-primary-100/60 active:bg-primary-100 flex items-center justify-center transition-colors disabled:opacity-50"
            >
              0
            </button>

            <button
              type="button"
              disabled={checking || pin.length === 0}
              onClick={handleBackspace}
              aria-label="Hapus 1 digit PIN"
              className="min-h-[58px] rounded-2xl text-primary-900 hover:bg-primary-100/60 active:bg-primary-100 flex items-center justify-center transition-colors disabled:opacity-30"
            >
              <Delete className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* Confirmation Modal for Lupa PIN? */}
      <Modal
        open={forgotOpen}
        title="Lupa PIN?"
        onClose={() => {
          if (!signingOut) setForgotOpen(false)
        }}
      >
        <div className="space-y-4">
          <p className="text-xs text-cashly-muted leading-relaxed">
            Keluar dari akun lalu masuk kembali dengan email dan password untuk membuka dan mengatur ulang PIN di perangkat ini.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={signingOut}
              onClick={() => setForgotOpen(false)}
              className="min-h-[44px] rounded-xl bg-cashly-bg border border-cashly-border text-xs font-semibold text-primary-900 hover:bg-primary-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleConfirmForgot}
              className="min-h-[44px] rounded-xl bg-cashly-expense hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              {signingOut ? 'Keluar...' : 'Keluar Akun'}
            </button>
          </div>
        </div>
      </Modal>
    </main>
  )
}
