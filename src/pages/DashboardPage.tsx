import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  HandCoins,
  Landmark,
  MessageSquareText,
  PieChart,
  Repeat,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { PrivacyAmount } from '../components/PrivacyAmount'
import { CategoryBadgeIcon, HeroMountainWave } from '../components/BrandMark'
import { ManualTxModal } from '../components/ManualTxModal'
import { Modal } from '../components/Modal'
import { SalaryAllocatorModal } from '../components/SalaryAllocatorModal'
import { TransactionDetailModal } from '../components/TransactionDetailModal'
import { Transaction, TransactionType, WalletType } from '../types'
import {
  formatCompactRupiah,
  formatDateHeading,
  formatDateShortLabel,
  formatMonthYearUpper,
  formatRupiah,
  getCurrentPeriodYM,
  getPeriodProgress,
  getTodayISO,
  isDateInPeriod,
} from '../lib/format'
import { computeTotalLiquidBalance } from '../lib/balance'

const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  bank: 'Bank',
  ewallet: 'E-Wallet',
  tunai: 'Kas fisik',
  kartu_kredit: 'Kartu Kredit',
}

const MORE_FEATURES = [
  { label: 'Anggaran', path: '/budget', icon: PieChart, bg: 'bg-[#E3F7F1]', fg: 'text-[#055A4B]' },
  { label: 'Goals', path: '/goals', icon: Target, bg: 'bg-[#DCFCE7]', fg: 'text-[#16A34A]' },
  { label: 'Aset', path: '/aset', icon: Landmark, bg: 'bg-[#DBEAFE]', fg: 'text-[#2563EB]' },
  { label: 'Investasi', path: '/investasi', icon: TrendingUp, bg: 'bg-[#E3FAEE]', fg: 'text-[#059669]' },
  { label: 'Utang', path: '/utang', icon: HandCoins, bg: 'bg-[#FFE4E6]', fg: 'text-[#E11D48]' },
  { label: 'Arus Kas', path: '/transaksi', icon: ArrowLeftRight, bg: 'bg-[#F3E8FF]', fg: 'text-[#7C3AED]' },
  { label: 'Automasi', path: '/automasi', icon: Repeat, bg: 'bg-[#FEF3C7]', fg: 'text-[#D97706]' },
  { label: 'Rupera AI', path: '/ai', icon: MessageSquareText, bg: 'bg-[#E3F7F1]', fg: 'text-[#023938]' },
]

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const {
    profile,
    wallets,
    walletBalances,
    categories,
    budgets,
    transactions,
    privacyMode,
    togglePrivacyMode,
    pendingSalaryOffer,
    dismissSalaryOffer,
  } = useCashly()

  const todayISO = getTodayISO()
  const currentYM = getCurrentPeriodYM()
  const { dayIndex, totalDays, remainingDays, startISO, endISO } = getPeriodProgress(
    profile.awal_periode
  )

  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [selectedWalletId, setSelectedWalletId] = useState<string>('all')
  const [walletMenuOpen, setWalletMenuOpen] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualType, setManualType] = useState<TransactionType>('keluar')
  const [moreOpen, setMoreOpen] = useState(false)
  const [detailTx, setDetailTx] = useState<Transaction | null>(null)
  const [salaryModalOpen, setSalaryModalOpen] = useState(false)
  const [salaryModalAmount, setSalaryModalAmount] = useState(0)
  const [salaryNotice, setSalaryNotice] = useState('')
  const walletMenuContainerRef = useRef<HTMLDivElement>(null)

  const selectedWallet = useMemo(
    () => (selectedWalletId === 'all' ? null : wallets.find((w) => w.id === selectedWalletId) || null),
    [selectedWalletId, wallets]
  )

  useEffect(() => {
    if (selectedWalletId !== 'all' && !wallets.some((w) => w.id === selectedWalletId)) {
      setSelectedWalletId('all')
    }
  }, [selectedWalletId, wallets])

  useEffect(() => {
    if (!walletMenuOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (
        walletMenuContainerRef.current &&
        !walletMenuContainerRef.current.contains(e.target as Node)
      ) {
        setWalletMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWalletMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [walletMenuOpen])

  const openQuickTx = (type: TransactionType) => {
    setManualType(type)
    setManualOpen(true)
  }

  const todayStats = useMemo(() => {
    const todayTx = transactions.filter((t) => {
      if (t.tanggal !== todayISO) return false
      if (!selectedWallet) return true
      return t.wallet_id === selectedWallet.id
    })
    const masuk = todayTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)
    const keluar = todayTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)
    return { masuk, keluar }
  }, [transactions, todayISO, selectedWallet])

  const monthStats = useMemo(() => {
    const monthTx = transactions.filter((t) => isDateInPeriod(t.tanggal, startISO, endISO))
    const totalOut = monthTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)
    const totalIn = monthTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)

    const totalBudget = budgets
      .filter((b) => b.periode === currentYM)
      .reduce((s, b) => s + b.batas, 0)

    const totalLiquidCash = computeTotalLiquidBalance(wallets, walletBalances)

    const hasBudget = totalBudget > 0
    const dailyBudgetRemaining = hasBudget
      ? Math.max(0, Math.round((totalBudget - totalOut) / remainingDays))
      : totalLiquidCash

    const spentByGroup = { kebutuhan: 0, keinginan: 0, tabungan: 0 }
    for (const tx of monthTx) {
      if (tx.tipe !== 'keluar') continue
      const cat = categories.find((c) => c.id === tx.category_id)
      const grp = cat?.kelompok
      if (grp === 'kebutuhan' || grp === 'keinginan' || grp === 'tabungan') {
        spentByGroup[grp] += tx.nominal
      } else {
        spentByGroup.kebutuhan += tx.nominal
      }
    }

    const baseBudget = totalBudget > 0 ? totalBudget : Math.max(totalIn, 5_000_000)
    const limitByGroup = {
      kebutuhan: Math.round((baseBudget * profile.persen_kebutuhan) / 100),
      keinginan: Math.round((baseBudget * profile.persen_keinginan) / 100),
      tabungan: Math.round((baseBudget * profile.persen_tabungan) / 100),
    }

    return {
      totalOut,
      totalIn,
      totalBudget,
      totalLiquidCash,
      hasBudget,
      dailyBudgetRemaining,
      spentByGroup,
      limitByGroup,
    }
  }, [transactions, startISO, endISO, currentYM, budgets, wallets, walletBalances, remainingDays, categories, profile])

  const calendarData = useMemo(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    const firstDay = new Date(year, month, 1)
    const startOffset = (firstDay.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const dailyNet: Record<string, number> = {}
    for (const tx of transactions) {
      if (!tx.tanggal.startsWith(currentYM) || tx.tipe === 'transfer') continue
      const delta = tx.tipe === 'masuk' ? tx.nominal : -tx.nominal
      dailyNet[tx.tanggal] = (dailyNet[tx.tanggal] || 0) + delta
    }

    const cells: Array<{ day: number | null; iso?: string; net?: number }> = []
    for (let i = 0; i < startOffset; i++) cells.push({ day: null })
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      cells.push({ day: d, iso, net: dailyNet[iso] })
    }
    return {
      title: formatMonthYearUpper(year, month),
      cells,
    }
  }, [transactions, currentYM])

  const selectedDayTransactions = useMemo(
    () => (selectedDay ? transactions.filter((t) => t.tanggal === selectedDay) : []),
    [selectedDay, transactions]
  )

  const displayedBalance = selectedWallet
    ? walletBalances[selectedWallet.id] ?? Number(selectedWallet.saldo_awal) ?? 0
    : monthStats.totalLiquidCash
  const liquidWalletCount = wallets.filter((w) => w.tipe !== 'kartu_kredit').length

  const recentTx = transactions.slice(0, 5)
  const dayRingPct = Math.round((dayIndex / totalDays) * 100)
  const netRatioPct =
    monthStats.totalIn > 0
      ? Math.round(((monthStats.totalIn - monthStats.totalOut) / monthStats.totalIn) * 100)
      : 0

  const groupRows = [
    {
      key: 'kebutuhan' as const,
      label: 'Kebutuhan',
      spent: monthStats.spentByGroup.kebutuhan,
      limit: monthStats.limitByGroup.kebutuhan,
      barColor: 'bg-primary-700',
    },
    {
      key: 'keinginan' as const,
      label: 'Keinginan',
      spent: monthStats.spentByGroup.keinginan,
      limit: monthStats.limitByGroup.keinginan,
      barColor: 'bg-primary-400',
    },
    {
      key: 'tabungan' as const,
      label: 'Tabungan',
      spent: monthStats.spentByGroup.tabungan,
      limit: monthStats.limitByGroup.tabungan,
      barColor: 'bg-cashly-income',
    },
  ]

  return (
    <div className="space-y-5 pb-6">
      {/* Greeting Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-[22px] font-bold text-cashly-ink tracking-tight leading-tight">
            Halo, {profile.nama}
          </h1>
          <p className="text-xs text-cashly-muted mt-0.5">Semoga harimu menyenangkan</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/ai')}
          className="h-10 px-3.5 rounded-full bg-primary-100 hover:bg-primary-200/70 text-primary-700 font-heading font-semibold text-xs flex items-center gap-1.5 transition-colors shrink-0"
        >
          <MessageSquareText className="w-4 h-4" aria-hidden="true" />
          Rupera AI
        </button>
      </div>

      {pendingSalaryOffer && pendingSalaryOffer > 0 && (
        <section
          aria-label="Tawaran bagi gaji otomatis"
          className="rounded-2xl bg-white border border-primary-200 p-3.5 shadow-card space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-heading text-[13px] font-semibold text-cashly-ink">
                Gaji {formatRupiah(pendingSalaryOffer)} sudah tercatat
              </div>
              <p className="text-xs text-cashly-muted mt-0.5">
                Mau langsung bagi otomatis ke anggaran bulan ini sesuai proporsimu?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSalaryModalAmount(pendingSalaryOffer)
                setSalaryModalOpen(true)
              }}
              className="flex-1 min-h-[40px] px-3 rounded-xl emerald-cta text-white text-xs font-semibold"
            >
              Bagi Gaji Sekarang
            </button>
            <button
              type="button"
              onClick={dismissSalaryOffer}
              className="min-h-[40px] px-3.5 rounded-xl bg-cashly-bg border border-cashly-border text-xs font-semibold text-cashly-muted hover:text-cashly-ink"
            >
              Nanti
            </button>
          </div>
        </section>
      )}

      {salaryNotice && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-cashly-income"
        >
          <span>{salaryNotice}</span>
          <button
            type="button"
            onClick={() => setSalaryNotice('')}
            className="text-[11px] underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Obsidian-Emerald Hero Card — Wave strictly contained ABOVE divider */}
      <section
        ref={walletMenuContainerRef}
        aria-label="Ringkasan saldo dan hari ini"
        className="emerald-hero relative rounded-[22px] text-white"
      >
        <div className="relative overflow-hidden rounded-t-[22px] px-5 pt-4 pb-4">
          <HeroMountainWave className="pointer-events-none select-none absolute bottom-0 right-0 w-[44%] h-[84%]" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2.5">
              <div className="text-xs font-medium text-[#A4D8CA] shrink-0">
                {selectedWallet ? 'Saldo' : 'Total Saldo'}
              </div>

              {wallets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setWalletMenuOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={walletMenuOpen}
                  aria-label="Pilih dompet untuk melihat saldo"
                  className="min-h-[28px] max-w-[72%] px-3 py-1 rounded-full bg-white/[0.12] hover:bg-white/[0.2] active:bg-white/[0.24] border border-white/15 text-[11.5px] font-medium text-[#E2F7F0] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span className="text-left leading-tight break-words">
                    {selectedWallet ? selectedWallet.nama : 'Semua Dompet'}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      walletMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <div className="mt-1.5 flex items-center gap-2.5 min-h-[40px]">
              <div
                className={`font-num text-[28px] sm:text-[30px] font-bold tracking-tight leading-none ${
                  displayedBalance < 0 ? 'text-rose-200' : 'text-white'
                }`}
              >
                <PrivacyAmount
                  amount={displayedBalance}
                  hidden={privacyMode}
                  size="hero"
                />
              </div>
              <button
                type="button"
                onClick={togglePrivacyMode}
                className="w-9 h-9 rounded-full hover:bg-white/10 active:bg-white/15 flex items-center justify-center text-[#CBECE2] transition-colors shrink-0"
                aria-label={privacyMode ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              >
                {privacyMode ? (
                  <Eye className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#D8F3EB]">
              {displayedBalance < 0 ? (
                <ArrowDown className="w-3.5 h-3.5 text-rose-300 stroke-[2.5] shrink-0" aria-hidden="true" />
              ) : (
                <ArrowUp className="w-3.5 h-3.5 text-[#10B981] stroke-[2.5] shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {selectedWallet
                  ? displayedBalance < 0
                    ? selectedWallet.tipe === 'kartu_kredit'
                      ? 'Tagihan kartu kredit berjalan'
                      : 'Saldo minus: pengeluaran melebihi saldo awal'
                    : `${WALLET_TYPE_LABELS[selectedWallet.tipe]} · Saldo aktif saat ini`
                  : displayedBalance < 0
                    ? 'Saldo minus: pengeluaran melebihi saldo awal'
                    : monthStats.hasBudget
                      ? `Jatah harian ${formatRupiah(monthStats.dailyBudgetRemaining)} (${remainingDays} hari lagi)`
                      : netRatioPct >= 0
                        ? `Surplus ${netRatioPct}% periode ini`
                        : `Pengeluaran bulan ini ${formatRupiah(monthStats.totalOut)}`}
              </span>
            </div>
          </div>
        </div>

        {/* Clean Anti-Slop Wallet Dropdown Menu */}
        {walletMenuOpen && wallets.length > 0 && (
          <div
            role="listbox"
            aria-label="Daftar dompet"
            className="absolute right-4 top-12 z-30 min-w-[216px] max-w-[calc(100%-2rem)] max-h-[240px] overflow-y-auto rounded-[16px] bg-white text-cashly-ink border border-[#E2E8F0] shadow-modal p-1.5 space-y-0.5"
          >
            <button
              type="button"
              role="option"
              aria-selected={selectedWalletId === 'all'}
              onClick={() => {
                setSelectedWalletId('all')
                setWalletMenuOpen(false)
              }}
              className={`w-full min-h-[40px] px-3 py-2 rounded-[10px] flex items-center justify-between gap-3 text-left transition-colors ${
                selectedWalletId === 'all'
                  ? 'bg-[#F1F5F9] text-cashly-ink font-semibold'
                  : 'text-[#475569] hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs leading-snug whitespace-normal break-words">Semua Dompet</div>
                <div className="text-[10.5px] font-normal text-cashly-muted">
                  Gabungan {liquidWalletCount} dompet
                </div>
              </div>
              {selectedWalletId === 'all' && (
                <Check className="w-4 h-4 text-primary-700 shrink-0" aria-hidden="true" />
              )}
            </button>

            <div className="h-px bg-[#F1F5F9] my-1" />

            {wallets.map((w) => {
              const active = selectedWalletId === w.id
              return (
                <button
                  key={w.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedWalletId(w.id)
                    setWalletMenuOpen(false)
                  }}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-[10px] flex items-center justify-between gap-3 text-left transition-colors ${
                    active
                      ? 'bg-[#F1F5F9] text-cashly-ink font-semibold'
                      : 'text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs leading-snug whitespace-normal break-words">{w.nama}</div>
                    <div className="text-[10.5px] font-normal text-cashly-muted">
                      {WALLET_TYPE_LABELS[w.tipe]}
                    </div>
                  </div>
                  {active && (
                    <Check className="w-4 h-4 text-primary-700 shrink-0" aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* Lower cashflow strip cleanly separated below divider with ZERO chart overlap */}
        <div className="grid grid-cols-2 gap-3 px-5 py-3.5 border-t border-white/15 bg-black/10 rounded-b-[22px]">
          <div>
            <div className="text-[11px] text-[#A4D8CA]">Masuk hari ini</div>
            <div className="font-num text-sm font-semibold text-[#6EE7B7] mt-0.5">
              +{formatRupiah(todayStats.masuk)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#A4D8CA]">Keluar hari ini</div>
            <div className="font-num text-sm font-semibold text-rose-200 mt-0.5">
              -{formatRupiah(todayStats.keluar)}
            </div>
          </div>
        </div>
      </section>

      {/* Elevated 4-Icon Shortcut Card matching Reference Image 6 */}
      <section aria-label="Pintasan utama" className="cashly-card px-2.5 py-4">
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => openQuickTx('masuk')}
            className="flex flex-col items-center gap-2 py-0.5 group"
          >
            <span className="w-12 h-12 rounded-full bg-[#E3FAEE] text-[#059669] group-hover:scale-105 flex items-center justify-center transition-transform">
              <ArrowUp className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-medium text-cashly-ink text-center leading-tight">
              Tambah
              <br />
              Pemasukan
            </span>
          </button>

          <button
            type="button"
            onClick={() => openQuickTx('keluar')}
            className="flex flex-col items-center gap-2 py-0.5 group"
          >
            <span className="w-12 h-12 rounded-full bg-[#FFE4E6] text-[#F43F5E] group-hover:scale-105 flex items-center justify-center transition-transform">
              <ArrowDown className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-medium text-cashly-ink text-center leading-tight">
              Tambah
              <br />
              Pengeluaran
            </span>
          </button>

          <button
            type="button"
            onClick={() => openQuickTx('transfer')}
            className="flex flex-col items-center gap-2 py-0.5 group"
          >
            <span className="w-12 h-12 rounded-full bg-[#E3F7F1] text-[#055A4B] group-hover:scale-105 flex items-center justify-center transition-transform">
              {/* Crisp filled paper plane icon matching Reference Image 6 */}
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M21.426 2.574a1.25 1.25 0 0 0-1.318-.282L2.883 8.918a1.25 1.25 0 0 0 .06 2.345l6.522 2.273 2.272 6.522a1.25 1.25 0 0 0 2.345.06l6.626-17.226a1.25 1.25 0 0 0-.282-1.318ZM10.9 12.1l6.17-5.17-4.53 6.81-1.64-1.64Z" />
              </svg>
            </span>
            <span className="text-[11px] font-medium text-cashly-ink text-center leading-tight">
              Transfer
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center gap-2 py-0.5 group"
          >
            <span className="w-12 h-12 rounded-full bg-[#E3F7F1] text-[#055A4B] group-hover:scale-105 flex items-center justify-center transition-transform">
              {/* Crisp solid 4-square grid icon matching Reference Image 6 */}
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2" />
                <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2" />
                <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2" />
                <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2" />
              </svg>
            </span>
            <span className="text-[11px] font-medium text-cashly-ink text-center leading-tight">
              Lainnya
            </span>
          </button>
        </div>
      </section>

      {/* Transaksi Terbaru (Clean minimal: Title + Date/Day only; tap row for full detail) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-heading text-[15px] font-semibold text-cashly-ink">
            Transaksi Terbaru
          </h2>
          <Link
            to="/transaksi"
            className="text-xs font-semibold text-primary-700 hover:text-primary-900 hover:underline py-1"
          >
            Lihat Semua
          </Link>
        </div>

        <div className="cashly-card px-4 py-1">
          {recentTx.length === 0 ? (
            <div className="py-7 text-center space-y-3">
              <p className="font-heading text-sm font-semibold text-cashly-ink">
                Belum ada transaksi tercatat
              </p>
              <p className="text-xs text-cashly-muted">
                Mulai catat pengeluaran atau pemasukan pertamamu lewat Rupera AI.
              </p>
              <button
                type="button"
                onClick={() => navigate('/ai')}
                className="min-h-[42px] px-4 rounded-xl emerald-cta text-white text-xs font-semibold"
              >
                Catat Lewat Chat
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2F5]">
              {recentTx.map((tx) => {
                const cat = categories.find((c) => c.id === tx.category_id)
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setDetailTx(tx)}
                    className="w-full flex items-center justify-between gap-3 py-3.5 text-left hover:bg-[#F8FAFC]/80 -mx-1 px-1 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryBadgeIcon name={cat?.nama || tx.judul} tipe={tx.tipe} />
                      <div className="min-w-0">
                        <div className="font-heading font-semibold text-[13.5px] text-cashly-ink truncate">
                          {tx.judul}
                        </div>
                        <div className="text-[11.5px] text-cashly-muted mt-0.5">
                          {formatDateShortLabel(tx.tanggal)}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`font-num text-[13.5px] font-semibold shrink-0 ${
                        tx.tipe === 'masuk'
                          ? 'text-cashly-income'
                          : tx.tipe === 'keluar'
                            ? 'text-cashly-expense'
                            : 'text-cashly-ink'
                      }`}
                    >
                      {tx.tipe === 'masuk' ? '+' : tx.tipe === 'keluar' ? '-' : ''}
                      {formatRupiah(tx.nominal)}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Progres Pengeluaran */}
      <section className="cashly-card p-5">
        <div className="flex items-center gap-3.5 mb-5">
          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="23" fill="none" stroke="#E8F7F2" strokeWidth="5" />
              <circle
                cx="28"
                cy="28"
                r="23"
                fill="none"
                stroke="#055A4B"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 23}
                strokeDashoffset={2 * Math.PI * 23 * (1 - dayRingPct / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="text-[10px] font-medium text-cashly-muted">Hari</span>
              <span className="font-num text-sm font-bold text-cashly-ink">{dayIndex}</span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="font-heading text-[15px] font-semibold text-cashly-ink">
              Progres Pengeluaran
            </h2>
            <p className="text-xs text-cashly-muted">
              Hari {dayIndex} dari {totalDays} · {profile.persen_kebutuhan}/{profile.persen_keinginan}/
              {profile.persen_tabungan}
            </p>
          </div>
          <Link
            to="/budget"
            className="text-xs font-semibold text-primary-700 hover:underline px-2 py-2"
          >
            Atur
          </Link>
        </div>

        <div className="space-y-3.5">
          {groupRows.map((row) => {
            const pct = row.limit > 0 ? Math.round((row.spent / row.limit) * 100) : 0
            let status = 'Masih aman'
            if (row.key === 'tabungan' && pct === 0) status = 'Belum ada setoran'
            else if (pct >= 100) status = 'Melewati batas'
            else if (pct >= 80) status = 'Mendekati batas'

            return (
              <div key={row.key}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-semibold text-cashly-ink">{row.label}</span>
                    <span
                      className={`text-xs ${
                        pct >= 100
                          ? 'text-cashly-expense font-semibold'
                          : pct >= 80
                            ? 'text-cashly-warning font-semibold'
                            : 'text-cashly-muted'
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                  <span className="font-num font-bold text-cashly-ink">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#EDF2F5] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 100
                        ? 'bg-cashly-expense'
                        : pct >= 80
                          ? 'bg-amber-500'
                          : row.barColor
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Aktivitas Bulan Ini (Kalender) */}
      <section className="cashly-card p-5">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-heading text-[15px] font-semibold text-cashly-ink">
            Aktivitas Bulan Ini
          </h2>
          <span className="text-xs font-semibold text-cashly-muted">{calendarData.title}</span>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-cashly-muted mb-1.5">
          {['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarData.cells.map((cell, idx) => {
            if (!cell.day || !cell.iso) {
              return <div key={`empty-${idx}`} className="min-h-[44px] rounded-xl bg-cashly-bg/60" />
            }
            const isToday = cell.iso === todayISO
            const isSelected = cell.iso === selectedDay
            const hasActivity = cell.net !== undefined && cell.net !== 0
            const isPos = (cell.net || 0) > 0

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : cell.iso!)}
                aria-label={`Tanggal ${cell.day}${hasActivity ? `, bersih ${formatRupiah(cell.net!)}` : ''}`}
                aria-pressed={isSelected}
                className={`min-h-[44px] rounded-xl p-1.5 flex flex-col justify-between text-left transition-colors border ${
                  isSelected
                    ? 'border-primary-700 bg-primary-100'
                    : isToday
                      ? 'border-primary-400 bg-primary-50'
                      : hasActivity
                        ? isPos
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-[#EDF2F5] bg-[#FFF5F5]'
                        : 'border-transparent bg-cashly-bg/70 hover:bg-primary-50'
                }`}
              >
                <span className="text-[11px] font-semibold text-cashly-ink leading-none">
                  {cell.day}
                </span>
                {hasActivity && (
                  <span
                    className={`font-num text-[10px] font-semibold leading-none truncate ${
                      isPos ? 'text-cashly-income' : 'text-cashly-expense'
                    }`}
                  >
                    {formatCompactRupiah(cell.net!)}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {selectedDay && (
          <div className="mt-4 pt-3.5 border-t border-[#EDF2F5]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-cashly-ink">
                Catatan {formatDateHeading(selectedDay)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="text-xs text-primary-700 font-semibold hover:underline px-2 py-1"
              >
                Tutup
              </button>
            </div>
            {selectedDayTransactions.length === 0 ? (
              <p className="text-xs text-cashly-muted">Tidak ada transaksi di tanggal ini.</p>
            ) : (
              <div className="divide-y divide-[#EDF2F5]">
                {selectedDayTransactions.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setDetailTx(tx)}
                    className="w-full flex items-center justify-between gap-2 py-2.5 text-xs text-left hover:bg-[#F8FAFC] rounded-lg px-1"
                  >
                    <span className="font-semibold text-cashly-ink truncate">{tx.judul}</span>
                    <span
                      className={`font-num font-semibold shrink-0 ${
                        tx.tipe === 'masuk'
                          ? 'text-cashly-income'
                          : tx.tipe === 'keluar'
                            ? 'text-cashly-expense'
                            : 'text-cashly-ink'
                      }`}
                    >
                      {tx.tipe === 'masuk' ? '+' : tx.tipe === 'keluar' ? '-' : ''}
                      {formatRupiah(tx.nominal)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Menu Lainnya Bottom Sheet Modal */}
      <Modal open={moreOpen} title="Semua Fitur" onClose={() => setMoreOpen(false)}>
        <div className="grid grid-cols-4 gap-3 pt-1">
          {MORE_FEATURES.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMoreOpen(false)
                  navigate(item.path)
                }}
                className="flex flex-col items-center gap-2 py-2 rounded-2xl hover:bg-cashly-bg transition-colors group"
              >
                <span
                  className={`w-12 h-12 rounded-full ${item.bg} ${item.fg} group-hover:scale-105 flex items-center justify-center transition-transform`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-[11.5px] font-medium text-cashly-ink text-center leading-tight">
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </Modal>

      <ManualTxModal
        open={manualOpen}
        initialType={manualType}
        onClose={() => setManualOpen(false)}
      />

      <SalaryAllocatorModal
        open={salaryModalOpen}
        initialSalary={salaryModalAmount}
        onClose={() => setSalaryModalOpen(false)}
        onApplied={(msg) => setSalaryNotice(msg)}
      />

      <TransactionDetailModal
        tx={detailTx}
        wallets={wallets}
        categories={categories}
        onClose={() => setDetailTx(null)}
      />
    </div>
  )
}
