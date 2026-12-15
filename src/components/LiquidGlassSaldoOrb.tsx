import React from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Wallet as WalletIcon,
} from 'lucide-react'
import { PrivacyAmount } from './PrivacyAmount'
import { Wallet, WalletType } from '../types'
import { formatRupiah } from '../lib/format'
import { CALM_SPRING, SMOOTH_EASE, TAP_ICON, TAP_PRESS } from '../lib/motion'

const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  bank: 'Bank',
  ewallet: 'E-Wallet',
  tunai: 'Kas fisik',
  kartu_kredit: 'Kartu Kredit',
}

interface LiquidGlassSaldoOrbProps {
  displayedBalance: number
  privacyMode: boolean
  onTogglePrivacy: () => void
  wallets: Wallet[]
  walletBalances: Record<string, number>
  selectedWallet: Wallet | null
  selectedWalletId: string
  onSelectWallet: (id: string) => void
  walletMenuOpen: boolean
  setWalletMenuOpen: React.Dispatch<React.SetStateAction<boolean>>
  walletMenuContainerRef: React.RefObject<HTMLDivElement>
  totalLiquidCash: number
  liquidWalletCount: number
  statusLine: string
  isNegative: boolean
}

export const LiquidGlassSaldoOrb: React.FC<LiquidGlassSaldoOrbProps> = ({
  displayedBalance,
  privacyMode,
  onTogglePrivacy,
  wallets,
  walletBalances,
  selectedWallet,
  selectedWalletId,
  onSelectWallet,
  walletMenuOpen,
  setWalletMenuOpen,
  walletMenuContainerRef,
  totalLiquidCash,
  liquidWalletCount,
  statusLine,
  isNegative,
}) => {
  return (
    <section
      ref={walletMenuContainerRef}
      aria-label="Ringkasan saldo utama"
      className="relative mx-auto w-full max-w-[376px] pt-2 pb-1"
    >
      {/* Floating 3D Bar Stat Glass Orb (top-right rim matching FigCraft 01) */}
      <motion.img
        src="/v3/3d-bar-stat-orb.png"
        alt=""
        draggable={false}
        initial={{ opacity: 0, scale: 0.9, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none select-none absolute -top-2 right-5 z-20 w-[52px] h-[52px] object-contain drop-shadow-[0_8px_16px_rgba(2,59,49,0.22)] v3-orb-bob"
      />

      {/* Main 3D Liquid Glass Capsule — sized cleanly so Semua Dompet + Surplus stay 100% centered inside */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full min-h-[246px] flex flex-col items-center justify-center px-7 pt-7 pb-7"
      >
        {/* Base 3D Liquid Glass Capsule Asset from repov3.figcraft */}
        <img
          src="/v3/3d-liquid-glass-capsule.png"
          alt=""
          draggable={false}
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-fill drop-shadow-[0_16px_26px_rgba(2,59,49,0.2)]"
        />

        {/* Living Animated Liquid Wave Layer tightly clipped inside the curved inner glass bowl */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[15%] bottom-[19%] h-[30%] overflow-hidden opacity-75"
          style={{
            borderRadius: '44% 44% 48% 48% / 28% 28% 72% 72%',
            maskImage:
              'radial-gradient(ellipse 84% 78% at 50% 62%, black 42%, transparent 96%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 78% at 50% 62%, black 42%, transparent 96%)',
          }}
        >
          {/* Back emerald current (slow) */}
          <svg
            viewBox="0 0 600 80"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-[200%] h-full v3-liquid-wave-b"
          >
            <path
              d="M0 32 Q 75 16, 150 32 T 300 32 T 450 32 T 600 32 L 600 80 L 0 80 Z"
              fill="rgba(16, 185, 129, 0.30)"
            />
          </svg>
          {/* Front deep-emerald current (smooth) */}
          <svg
            viewBox="0 0 600 80"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-[200%] h-[82%] v3-liquid-wave-a"
          >
            <path
              d="M0 36 Q 75 50, 150 34 T 300 36 T 450 34 T 600 36 L 600 80 L 0 80 Z"
              fill="rgba(4, 120, 87, 0.36)"
            />
          </svg>
        </div>

        {/* Orb Foreground Content (100% contained inside the glass capsule) */}
        <div className="relative z-10 w-full flex flex-col items-center text-center">
          {/* Label + Eye Toggle */}
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-[12.5px] font-medium text-[#0B3B33]">
              {selectedWallet ? `Saldo ${selectedWallet.nama}` : 'Total Saldo'}
            </span>
            <motion.button
              type="button"
              whileTap={TAP_ICON}
              transition={CALM_SPRING}
              onClick={onTogglePrivacy}
              className="w-7 h-7 rounded-full hover:bg-[#055A4B]/10 flex items-center justify-center text-[#0B3B33]"
              aria-label={privacyMode ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            >
              {privacyMode ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </motion.button>
          </div>

          {/* Primary Balance Amount */}
          <motion.div
            key={`${selectedWalletId}-${privacyMode ? 'hidden' : 'shown'}`}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SMOOTH_EASE}
            className={`mt-0.5 font-num text-[30px] sm:text-[32px] font-bold tracking-tight leading-tight ${
              isNegative ? 'text-[#B91C1C]' : 'text-[#023028]'
            }`}
          >
            <PrivacyAmount amount={displayedBalance} hidden={privacyMode} size="hero" />
          </motion.div>

          {/* Wallet Filter Pill inside Orb — 100% solid white */}
          {wallets.length > 0 && (
            <motion.button
              type="button"
              whileTap={TAP_PRESS}
              transition={CALM_SPRING}
              onClick={() => setWalletMenuOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={walletMenuOpen}
              aria-label="Pilih dompet untuk melihat saldo"
              className="mt-2 h-[30px] px-3.5 rounded-full bg-white hover:bg-[#F9FDFA] border border-[#E2EFEA] shadow-[0_4px_12px_rgba(2,59,49,0.12)] text-[11.5px] font-semibold text-[#0B2E28] inline-flex items-center gap-1.5"
            >
              <WalletIcon className="w-3.5 h-3.5 text-[#056350] shrink-0" aria-hidden="true" />
              <span className="max-w-[148px] truncate">
                {selectedWallet ? selectedWallet.nama : 'Semua Dompet'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#475569] transition-transform duration-150 ${
                  walletMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </motion.button>
          )}

          {/* Liquid Base Status Strip — centered cleanly inside the lower glass orb */}
          <Link
            to="/laporan"
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#023D31]/50 backdrop-blur-sm border border-white/25 text-[11px] font-semibold text-white hover:bg-[#023D31]/65 transition-colors max-w-[82%]"
          >
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              {isNegative ? (
                <ArrowDown className="w-2.5 h-2.5 text-rose-200 stroke-[2.6]" aria-hidden="true" />
              ) : (
                <ArrowUp className="w-2.5 h-2.5 text-[#A7F3D0] stroke-[2.6]" aria-hidden="true" />
              )}
            </span>
            <span className="truncate">{statusLine}</span>
            <ChevronRight className="w-3.5 h-3.5 text-white/80 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </motion.div>

      {/* Animated Wallet Picker Dropdown (Opsi B Solid Frost Pearl) */}
      <AnimatePresence>
        {walletMenuOpen && wallets.length > 0 && (
          <motion.div
            key="wallet-dropdown"
            role="listbox"
            aria-label="Daftar dompet"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={SMOOTH_EASE}
            className="absolute left-1/2 -translate-x-1/2 top-[178px] z-30 w-[256px] max-h-[240px] overflow-y-auto rounded-[18px] bg-[#F9FDFA] text-cashly-ink border border-[#D6EBE3] shadow-[0_16px_38px_rgba(2,59,49,0.2)] p-1.5 space-y-0.5"
          >
            <button
              type="button"
              role="option"
              aria-selected={selectedWalletId === 'all'}
              onClick={() => {
                onSelectWallet('all')
                setWalletMenuOpen(false)
              }}
              className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                selectedWalletId === 'all'
                  ? 'bg-[#E6F7F1] text-[#045243] font-semibold'
                  : 'hover:bg-[#F4FBF8] text-cashly-ink'
              }`}
            >
              <div>
                <div className="font-semibold">Semua Dompet</div>
                <div className="text-[10.5px] text-cashly-muted">{liquidWalletCount} dompet likuid</div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-num text-[11px] font-semibold">
                  {privacyMode ? '••••' : formatRupiah(totalLiquidCash)}
                </span>
                {selectedWalletId === 'all' && <Check className="w-3.5 h-3.5 text-[#047857]" />}
              </div>
            </button>

            {wallets.map((w) => {
              const bal = walletBalances[w.id] ?? Number(w.saldo_awal) ?? 0
              const active = selectedWalletId === w.id
              return (
                <button
                  key={w.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onSelectWallet(w.id)
                    setWalletMenuOpen(false)
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                    active
                      ? 'bg-[#E6F7F1] text-[#045243] font-semibold'
                      : 'hover:bg-[#F4FBF8] text-cashly-ink'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{w.nama}</div>
                    <div className="text-[10.5px] text-cashly-muted">{WALLET_TYPE_LABELS[w.tipe]}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`font-num text-[11px] font-semibold ${bal < 0 ? 'text-cashly-expense' : ''}`}>
                      {privacyMode ? '••••' : formatRupiah(bal)}
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[#047857]" />}
                  </div>
                </button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
