import React, { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart2,
  BookOpen,
  Camera,
  Home,
  Info,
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
import { ReceiptScanModal } from './ReceiptScanModal'
import { GuideModal } from './GuideModal'
import { CashlyLeafBadge } from './BrandMark'
import { registerOverlay, unregisterOverlay } from '../lib/systemBar'
import { TransactionType } from '../types'

export const Layout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { mode, clearToEmptyLocal } = useCashly()
  const [fabOpen, setFabOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualType, setManualType] = useState<TransactionType>('keluar')
  const [receiptOpen, setReceiptOpen] = useState(false)

  const isAiPage = location.pathname === '/ai'

  useEffect(() => {
    if (!fabOpen) return
    registerOverlay()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFabOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      unregisterOverlay()
    }
  }, [fabOpen])

  const openManual = (type: TransactionType) => {
    setFabOpen(false)
    setManualType(type)
    setManualOpen(true)
  }

  return (
    <div className="min-h-[100dvh] bg-cashly-bg flex flex-col items-center">
      <div className="w-full max-w-md lg:max-w-3xl min-h-[100dvh] flex flex-col relative safe-pb-main">
        {/* Clean Cashly v2 Top Bar seamlessly matching iOS Dynamic Island color */}
        <header className="sticky top-0 z-30 bg-cashly-bg border-b border-[#EDF2F5] px-4 pb-2.5 safe-pt-header flex items-center justify-between">
          <NavLink
            to="/"
            className="flex items-center gap-2.5 min-h-[42px] pr-2 rounded-xl"
            aria-label="Ke halaman Beranda Rupera"
          >
            <CashlyLeafBadge size="sm" />
            <span className="font-heading text-[19px] font-bold tracking-tight text-cashly-ink">
              Rupera
            </span>
            {mode === 'local' && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-100 text-primary-700">
                Lokal
              </span>
            )}
          </NavLink>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="w-10 h-10 rounded-full bg-white border border-[#E6EEF0] flex items-center justify-center text-cashly-ink hover:bg-primary-50 active:bg-primary-100 transition-colors"
              aria-label="Buka panduan penggunaan"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              aria-expanded={infoOpen}
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                infoOpen
                  ? 'bg-primary-100 border-primary-200 text-primary-700'
                  : 'bg-white border-[#E6EEF0] text-cashly-ink hover:bg-primary-50'
              }`}
              aria-label="Info status aplikasi"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Honest local sample banner */}
        {infoOpen && (
          <div className="mx-4 mt-3 p-4 rounded-2xl bg-white border border-[#EDF2F5] shadow-card text-xs text-cashly-ink flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="font-heading font-semibold text-sm">
                {mode === 'local' ? 'Mode Lokal dengan Data Contoh' : 'Sinkronisasi Akun Aktif'}
              </p>
              <p className="text-cashly-muted leading-relaxed">
                {mode === 'local'
                  ? 'Angka awal adalah data contoh agar kamu bisa langsung menguji fitur, atau bersihkan data contoh untuk mulai dari nol.'
                  : 'Catatan keuanganmu tersimpan aman di akun pribadi dengan enkripsi dan privasi penuh.'}
              </p>
              {mode === 'local' && (
                <button
                  type="button"
                  onClick={() => {
                    clearToEmptyLocal()
                    setInfoOpen(false)
                  }}
                  className="text-xs font-semibold text-primary-700 underline hover:text-primary-900"
                >
                  Hapus data contoh dan mulai dari kosong
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              className="w-9 h-9 rounded-full hover:bg-cashly-bg flex items-center justify-center text-cashly-muted shrink-0"
              aria-label="Tutup informasi"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-4 pt-4">
          <Outlet />
        </main>

        {/* FAB Quick Action Sheet */}
        {fabOpen && (
          <div
            className="fixed inset-0 z-40 bg-[#0F172A]/45 flex items-end justify-center pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] px-4"
            onClick={() => setFabOpen(false)}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Pilih cara mencatat transaksi"
              className="w-full max-w-sm bg-white rounded-[24px] shadow-modal p-4 space-y-3 border border-[#EDF2F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-1">
                <span className="font-heading text-xs font-semibold text-cashly-muted">
                  Catat Aktivitas Baru
                </span>
                <button
                  type="button"
                  onClick={() => setFabOpen(false)}
                  className="w-9 h-9 rounded-full hover:bg-cashly-bg flex items-center justify-center text-cashly-muted"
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
                className="w-full min-h-[60px] flex items-center gap-3.5 p-3.5 rounded-2xl emerald-cta text-white text-left transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-heading font-semibold text-sm">Catat Lewat Rupera AI</div>
                  <div className="text-xs text-[#CBECE2]">
                    Ketik pesan singkat, konfirmasi sebelum tersimpan
                  </div>
                </div>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => openManual('keluar')}
                  className="min-h-[76px] flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl bg-cashly-bg hover:bg-primary-50 border border-[#EDF2F5] transition-colors text-center"
                >
                  <span className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center shrink-0">
                    <PenLine className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="font-heading font-semibold text-xs text-cashly-ink leading-tight">
                    Manual
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFabOpen(false)
                    setReceiptOpen(true)
                  }}
                  className="min-h-[76px] flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl bg-cashly-bg hover:bg-primary-50 border border-[#EDF2F5] transition-colors text-center"
                >
                  <span className="w-9 h-9 rounded-full bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="font-heading font-semibold text-xs text-cashly-ink leading-tight">
                    Foto Struk
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openManual('transfer')}
                  className="min-h-[76px] flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl bg-cashly-bg hover:bg-primary-50 border border-[#EDF2F5] transition-colors text-center"
                >
                  <span className="w-9 h-9 rounded-full bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Repeat className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="font-heading font-semibold text-xs text-cashly-ink leading-tight">
                    Transfer
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Flush White Bottom Navigation Bar matching Cashly v2 FigCraft */}
        <nav
          aria-label="Navigasi utama"
          className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#EDF2F5] shadow-nav safe-pb-dock"
        >
          <div className="w-full max-w-md lg:max-w-3xl mx-auto px-2 pt-2 grid grid-cols-5 items-center">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'text-primary-700 font-semibold'
                    : 'text-[#94A3B8] hover:text-cashly-ink font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Home
                    className={`w-5 h-5 mb-1 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span>Beranda</span>
                </>
              )}
            </NavLink>

            <NavLink
              to="/dompet"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'text-primary-700 font-semibold'
                    : 'text-[#94A3B8] hover:text-cashly-ink font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <WalletIcon
                    className={`w-5 h-5 mb-1 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span>Dompet</span>
                </>
              )}
            </NavLink>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setFabOpen((v) => !v)}
                aria-expanded={fabOpen}
                className="w-12 h-12 rounded-full emerald-fab flex items-center justify-center text-white transition-transform hover:scale-[1.03] active:scale-95"
                aria-label={fabOpen ? 'Tutup menu tambah' : 'Tambah transaksi atau buka Rupera AI'}
              >
                {fabOpen ? (
                  <X className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
                ) : isAiPage ? (
                  <MessageSquareText className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                ) : (
                  <Plus className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
                )}
              </button>
            </div>

            <NavLink
              to="/laporan"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'text-primary-700 font-semibold'
                    : 'text-[#94A3B8] hover:text-cashly-ink font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <BarChart2
                    className={`w-5 h-5 mb-1 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span>Laporan</span>
                </>
              )}
            </NavLink>

            <NavLink
              to="/profil"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] rounded-xl text-[11px] transition-colors ${
                  isActive
                    ? 'text-primary-700 font-semibold'
                    : 'text-[#94A3B8] hover:text-cashly-ink font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <User
                    className={`w-5 h-5 mb-1 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                    aria-hidden="true"
                  />
                  <span>Profil</span>
                </>
              )}
            </NavLink>
          </div>
        </nav>
      </div>

      <ManualTxModal
        open={manualOpen}
        initialType={manualType}
        onClose={() => setManualOpen(false)}
      />
      <ReceiptScanModal open={receiptOpen} onClose={() => setReceiptOpen(false)} />
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
