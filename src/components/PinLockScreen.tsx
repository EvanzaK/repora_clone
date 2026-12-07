import React, { useCallback, useEffect, useState } from 'react'
import { Check, Delete } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { Modal } from './Modal'
import { CashlyLeafBadge } from './BrandMark'

export const PinLockScreen: React.FC = () => {
  const { verifyAppPin, disableAppPin, signOut } = useCashly()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const handleVerify = useCallback(
    async (value: string) => {
      if (checking || (value.length !== 4 && value.length !== 6)) return
      setChecking(true)
      const ok = await verifyAppPin(value)
      setChecking(false)
      if (!ok) {
        setError('PIN salah. Coba lagi.')
        setPin('')
      }
    },
    [checking, verifyAppPin]
  )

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

  // Sync iOS status bar / Dynamic Island tint & page background seamlessly with the dark emerald vault
  useEffect(() => {
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    const prevTheme = metaTheme?.getAttribute('content') || '#F8FAFC'
    const prevHtmlBg = document.documentElement.style.backgroundColor
    const prevBodyBg = document.body.style.backgroundColor

    metaTheme?.setAttribute('content', '#06534B')
    document.documentElement.style.backgroundColor = '#06534B'
    document.body.style.backgroundColor = '#06534B'

    return () => {
      metaTheme?.setAttribute('content', prevTheme)
      document.documentElement.style.backgroundColor = prevHtmlBg
      document.body.style.backgroundColor = prevBodyBg
    }
  }, [])

  useEffect(() => {
    if (forgotOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault()
        void handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
      } else if (e.key === 'Enter' && (pin.length === 4 || pin.length === 6)) {
        e.preventDefault()
        void handleVerify(pin)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [forgotOpen, handleDigit, handleBackspace, handleVerify, pin])

  const handleConfirmForgot = async () => {
    setSigningOut(true)
    try {
      disableAppPin()
      await signOut()
      setForgotOpen(false)
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="fixed inset-0 z-50 min-h-[100dvh] emerald-vault text-white flex flex-col items-center overflow-y-auto">
      <div className="w-full max-w-sm flex-1 flex flex-col justify-between px-6 pt-[calc(env(safe-area-inset-top,0px)+2.25rem)] pb-[calc(env(safe-area-inset-bottom,0px)+2rem)]">
        {/* Top Group: Logo -> Masukkan PIN Anda -> PIN Dots -> Lupa PIN? (ABOVE keypad) */}
        <section className="flex flex-col items-center text-center pt-4">
          <CashlyLeafBadge size="md" variant="vault" />

          <h1 className="mt-6 font-heading text-[19px] font-semibold tracking-tight text-white">
            Masukkan PIN Anda
          </h1>

          {/* 6 PIN Dots */}
          <div
            className="mt-6 flex items-center justify-center gap-4"
            aria-label={`PIN terisi ${pin.length} digit`}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full border-[1.6px] transition-all ${
                  idx < pin.length
                    ? 'bg-white border-white scale-105'
                    : 'bg-transparent border-[#7FB9AC]'
                }`}
              />
            ))}
          </div>

          {/* Lupa PIN? cleanly positioned right below dots & above numeric keypad */}
          <button
            type="button"
            onClick={() => setForgotOpen(true)}
            className="mt-5 px-4 py-1.5 rounded-full text-[13px] font-medium text-[#8ED5C2] hover:text-white hover:bg-white/10 transition-colors"
          >
            Lupa PIN?
          </button>

          {/* Status / Error Slot */}
          <div className="min-h-[22px] mt-1 flex items-center justify-center">
            {error ? (
              <p role="alert" className="text-xs font-semibold text-rose-300">
                {error}
              </p>
            ) : checking ? (
              <p role="status" className="text-xs font-medium text-[#8ED5C2]">
                Memeriksa...
              </p>
            ) : null}
          </div>
        </section>

        {/* Bottom Group: Circular Translucent Emerald Glass Keypad */}
        <section aria-label="Papan angka PIN" className="w-full max-w-[292px] mx-auto pt-4">
          <div className="grid grid-cols-3 gap-x-7 gap-y-4 place-items-center">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                disabled={checking}
                onClick={() => void handleDigit(d)}
                className="w-[74px] h-[74px] rounded-full bg-gradient-to-br from-[#1A665E]/75 to-[#0C4742]/75 border border-[#2D7E75]/70 font-heading text-[24px] font-semibold text-white hover:from-[#21786F] hover:to-[#115751] active:scale-95 flex items-center justify-center transition-all disabled:opacity-50"
              >
                {d}
              </button>
            ))}

            {/* Backspace */}
            <button
              type="button"
              disabled={checking || pin.length === 0}
              onClick={handleBackspace}
              aria-label="Hapus 1 digit PIN"
              className="w-[74px] h-[74px] rounded-full bg-[#11524E]/65 border border-[#2D7E75]/70 text-white hover:bg-[#196762] active:scale-95 flex items-center justify-center transition-all disabled:opacity-35"
            >
              <Delete className="w-6 h-6" aria-hidden="true" />
            </button>

            {/* 0 */}
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleDigit('0')}
              className="w-[74px] h-[74px] rounded-full bg-gradient-to-br from-[#1A665E]/75 to-[#0C4742]/75 border border-[#2D7E75]/70 font-heading text-[24px] font-semibold text-white hover:from-[#21786F] hover:to-[#115751] active:scale-95 flex items-center justify-center transition-all disabled:opacity-50"
            >
              0
            </button>

            {/* Confirm */}
            <button
              type="button"
              disabled={checking || (pin.length !== 4 && pin.length !== 6)}
              onClick={() => void handleVerify(pin)}
              aria-label="Konfirmasi PIN"
              className="w-[74px] h-[74px] rounded-full bg-gradient-to-br from-[#147863] to-[#095445] border border-[#2E9680]/80 text-white hover:from-[#188C74] hover:to-[#0C6856] active:scale-95 flex items-center justify-center transition-all disabled:opacity-45"
            >
              <Check className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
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
              className="min-h-[44px] rounded-xl bg-cashly-bg border border-cashly-border text-xs font-semibold text-cashly-ink hover:bg-primary-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleConfirmForgot}
              className="min-h-[44px] rounded-xl bg-cashly-expense hover:bg-red-600 text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              {signingOut ? 'Keluar...' : 'Keluar Akun'}
            </button>
          </div>
        </div>
      </Modal>
    </main>
  )
}
