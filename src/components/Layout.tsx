import React, { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  BookOpen,
  Info,
  LayoutGrid,
  Lock,
  LockOpen,
  MessageSquareText,
  PenLine,
  Plus,
  Repeat,
  User,
  Wallet as WalletIcon,
  X,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { ManualTxModal } from './ManualTxModal'
import { GuideModal } from './GuideModal'
import { TransactionType } from '../types'

export const Layout: React.FC = () => {
  const navigate = useNavigate()
  const { mode, privacyMode, togglePrivacyMode, clearToEmptyLocal } = useCashly()
  const [fabOpen, setFabOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualType, setManualType] = useState<TransactionType>('keluar')

  useEffect(() => {
    if (!fabOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFabOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fabOpen])

  const openManual = (type: TransactionType) => {
    setFabOpen(false)
    setManualType(type)
    setManualOpen(true)
  }

  return (
    <div className="min-h-[100dvh] bg-cashly-bg flex flex-col items-center">
      <div className="w-full max-w-md lg:max-w-3xl min-h-[100dvh] flex flex-col relative safe-pb-main">
        {/* Solid opaque top header with iOS Dynamic Island safe-area padding */}
        <header className="sticky top-0 z-30 bg-cashly-bg border-b border-cashly-border px-4 pb-2.5 safe-pt-header flex items-center justify-between">
          <NavLink
            to="/"
            className="flex items-center gap-2 min-h-[44px] pr-2 rounded-xl"
            aria-label="Ke halaman Beranda Cashly"
          >
            <span
              className="w-8 h-8 rounded-lg bg-primary-900 text-white font-bold text-base flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              C
            </span>
            <span className="text-xl font-bold tracking-tight text-primary-900">
              Cashly<span className="text-primary-500">.</span>
            </span>
            {mode === 'local' && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary-100 text-primary-700">
                Mode Lokal
              </span>
            )}
          </NavLink>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-cashly-border flex items-center justify-center text-primary-900 hover:bg-primary-50 active:bg-primary-100 transition-colors"
              aria-label="Buka panduan penggunaan"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              aria-expanded={infoOpen}
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                infoOpen
                  ? 'bg-primary-100 border-primary-300 text-primary-900'
                  : 'bg-white border-cashly-border text-primary-900 hover:bg-primary-50'
              }`}
              aria-label="Info status aplikasi"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={togglePrivacyMode}
              aria-pressed={privacyMode}
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                privacyMode
                  ? 'bg-primary-900 border-primary-900 text-white'
                  : 'bg-white border-cashly-border text-primary-900 hover:bg-primary-50'
              }`}
              aria-label={privacyMode ? 'Tampilkan nominal' : 'Sembunyikan nominal (Mode Privasi)'}
            >
              {privacyMode ? (
                <Lock className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LockOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Honest local sample banner (R-38) */}
        {infoOpen && (
          <div className="mx-4 mt-3 p-3.5 rounded-xl bg-white border border-cashly-border text-xs text-primary-900 flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="font-bold">
                {mode === 'local' ? 'Mode Lokal dengan Data Contoh' : 'Terhubung ke Supabase Cloud'}
              </p>
              <p className="text-cashly-muted leading-relaxed">
                {mode === 'local'
                  ? 'Angka awal adalah data contoh agar kamu bisa langsung menguji fitur. Isi file .env untuk menghubungkan Supabase dan Cloudflare Workers AI, atau bersihkan data contoh untuk mulai dari nol.'
                  : 'Data tersimpan aman di PostgreSQL dengan Row Level Security dan Cloudflare Workers AI (ZDR).'}
              </p>
              {mode === 'local' && (
                <button
                  type="button"
                  onClick={() => {
                    clearToEmptyLocal()
                    setInfoOpen(false)
                  }}
                  className="text-xs font-semibold text-primary-500 underline hover:text-primary-700"
                >
                  Hapus data contoh dan mulai dari kosong
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-cashly-bg flex items-center justify-center text-cashly-muted"
              aria-label="Tutup informasi"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-4 pt-3">
          <Outlet />
        </main>

        {/* FAB Quick Action Sheet (Escape closable, solid backdrop) */}
        {fabOpen && (
          <div
            className="fixed inset-0 z-40 bg-primary-900/45 flex items-end justify-center pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] px-4"
            onClick={() => setFabOpen(false)}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Pilih cara mencatat transaksi"
              className="w-full max-w-sm bg-white rounded-2xl shadow-modal p-3.5 space-y-2.5 border border-cashly-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-cashly-muted">Catat Aktivitas Baru</span>
                <button
                  type="button"
                  onClick={() => setFabOpen(false)}
                  className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-cashly-bg flex items-center justify-center text-cashly-muted"
                  aria-label="Tutup menu tambah"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFabOpen(false)
                  navigate('/ai')
                }}
                className="w-full min-h-[56px] flex items-center gap-3.5 p-3.5 rounded-xl bg-primary-900 hover:bg-primary-800 active:bg-primary-900 text-white text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-bold text-sm">Catat Lewat Chat AI</div>
                  <div className="text-xs text-primary-100">
                    Ketik pesan singkat, konfirmasi sebelum tersimpan
                  </div>
                </div>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openManual('keluar')}
                  className="min-h-[52px] flex items-center gap-2.5 p-3 rounded-xl bg-cashly-bg hover:bg-primary-100 border border-cashly-border transition-colors text-left"
                >
                  <PenLine className="w-4 h-4 text-primary-700 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-xs text-primary-900">Input Manual</div>
                    <div className="text-[11px] text-cashly-muted">Masuk / Keluar</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openManual('transfer')}
                  className="min-h-[52px] flex items-center gap-2.5 p-3 rounded-xl bg-cashly-bg hover:bg-primary-100 border border-cashly-border transition-colors text-left"
                >
                  <Repeat className="w-4 h-4 text-primary-700 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-xs text-primary-900">Transfer</div>
                    <div className="text-[11px] text-cashly-muted">Pindah dompet</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Docked Bottom Navigation (anchored cleanly to bottom with iOS Home Indicator safe area) */}
        <nav
          aria-label="Navigasi utama"
          className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-cashly-border shadow-nav safe-pb-dock"
        >
          <div className="w-full max-w-md lg:max-w-3xl mx-auto px-2 pt-1.5 grid grid-cols-5 items-center">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-cashly-muted hover:text-primary-900 font-medium'
                }`
              }
            >
              <LayoutGrid className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>Beranda</span>
            </NavLink>

            <NavLink
              to="/dompet"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-cashly-muted hover:text-primary-900 font-medium'
                }`
              }
            >
              <WalletIcon className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>Dompet</span>
            </NavLink>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setFabOpen((v) => !v)}
                aria-expanded={fabOpen}
                className={`-mt-6 w-14 h-14 rounded-full flex items-center justify-center text-white border-4 border-cashly-bg transition-colors ${
                  fabOpen
                    ? 'bg-primary-900'
                    : 'bg-primary-500 hover:bg-primary-600 active:bg-primary-700'
                }`}
                aria-label={fabOpen ? 'Tutup menu tambah' : 'Tambah transaksi atau buka Chat AI'}
              >
                {fabOpen ? (
                  <X className="w-6 h-6" aria-hidden="true" />
                ) : (
                  <Plus className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
                )}
              </button>
            </div>

            <NavLink
              to="/transaksi"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-cashly-muted hover:text-primary-900 font-medium'
                }`
              }
            >
              <ArrowLeftRight className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>Transaksi</span>
            </NavLink>

            <NavLink
              to="/profil"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-cashly-muted hover:text-primary-900 font-medium'
                }`
              }
            >
              <User className="w-5 h-5 mb-0.5" aria-hidden="true" />
              <span>Profil</span>
            </NavLink>
          </div>
        </nav>
      </div>

      <ManualTxModal
        open={manualOpen}
        initialType={manualType}
        onClose={() => setManualOpen(false)}
      />
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
