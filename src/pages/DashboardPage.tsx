import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BarChart3,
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
import {
  formatCompactRupiah,
  formatDateHeading,
  formatMonthYearUpper,
  formatRupiah,
  getCurrentPeriodYM,
  getGreeting,
  getPeriodProgress,
  getTodayISO,
  isDateInPeriod,
} from '../lib/format'

const MAIN_MENU = [
  { label: 'Budget', path: '/budget', icon: PieChart },
  { label: 'Goals', path: '/goals', icon: Target },
  { label: 'Aset', path: '/aset', icon: Landmark },
  { label: 'Investasi', path: '/investasi', icon: TrendingUp },
  { label: 'Utang', path: '/utang', icon: HandCoins },
  { label: 'Chat AI', path: '/ai', icon: MessageSquareText },
  { label: 'Laporan', path: '/laporan', icon: BarChart3 },
  { label: 'Automasi', path: '/automasi', icon: Repeat },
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
  } = useCashly()

  const todayISO = getTodayISO()
  const currentYM = getCurrentPeriodYM()
  const greeting = getGreeting()
  const { dayIndex, totalDays, remainingDays, startISO, endISO } = getPeriodProgress(
    profile.awal_periode
  )

  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const todayStats = useMemo(() => {
    const todayTx = transactions.filter((t) => t.tanggal === todayISO)
    const masuk = todayTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)
    const keluar = todayTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)
    return { masuk, keluar }
  }, [transactions, todayISO])

  const monthStats = useMemo(() => {
    const monthTx = transactions.filter((t) => isDateInPeriod(t.tanggal, startISO, endISO))
    const totalOut = monthTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)
    const totalIn = monthTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)

    const totalBudget = budgets
      .filter((b) => b.periode === currentYM)
      .reduce((s, b) => s + b.batas, 0)

    const totalLiquidCash = wallets
      .filter((w) => w.tipe !== 'kartu_kredit')
      .reduce((s, w) => s + (walletBalances[w.id] || 0), 0)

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
      hasBudget,
      dailyBudgetRemaining,
      spentByGroup,
      limitByGroup,
    }
  }, [transactions, startISO, endISO, currentYM, budgets, wallets, walletBalances, remainingDays, categories, profile])

  const todayBudgetRatio =
    monthStats.dailyBudgetRemaining + todayStats.keluar > 0
      ? Math.min(
          100,
          Math.round(
            (todayStats.keluar / (monthStats.dailyBudgetRemaining + todayStats.keluar)) * 100
          )
        )
      : 0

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

  const recentTx = transactions.slice(0, 5)
  const dayRingPct = Math.round((dayIndex / totalDays) * 100)

  const groupRows = [
    {
      key: 'kebutuhan' as const,
      label: 'Kebutuhan',
      spent: monthStats.spentByGroup.kebutuhan,
      limit: monthStats.limitByGroup.kebutuhan,
      barColor: 'bg-primary-500',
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
    <div className="space-y-6 pb-6">
      {/* Top Greeting */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary-900 tracking-tight">Dashboard</h1>
          <p className="text-xs text-cashly-muted mt-0.5">
            {greeting.text}, {profile.nama}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/ai')}
          className="min-h-[44px] px-3.5 rounded-xl bg-primary-100 hover:bg-primary-200 text-primary-700 font-semibold text-xs flex items-center gap-2 transition-colors"
        >
          <MessageSquareText className="w-4 h-4" aria-hidden="true" />
          Catat via Chat
        </button>
      </div>

      {/* Focal Point: Navy Ledger Hero Card */}
      <section aria-label="Ringkasan hari ini" className="navy-ledger rounded-2xl p-5 text-white">
        <div className="mb-2">
          <span className="text-xs font-semibold text-primary-100">Sekilas Hari Ini</span>
        </div>

        <div className="font-num text-3xl font-bold tracking-tight min-h-[40px] flex items-center gap-3">
          <PrivacyAmount
            amount={monthStats.dailyBudgetRemaining}
            hidden={privacyMode}
            size="hero"
          />
          <button
            type="button"
            onClick={togglePrivacyMode}
            className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 active:bg-white/15 flex items-center justify-center text-white/95 transition-colors shrink-0"
            aria-label={privacyMode ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
          >
            {privacyMode ? (
              <Eye className="w-[22px] h-[22px]" aria-hidden="true" />
            ) : (
              <EyeOff className="w-[22px] h-[22px]" aria-hidden="true" />
            )}
          </button>
        </div>
        <p className="text-xs text-primary-100 mt-1">
          {monthStats.hasBudget
            ? `Budget harian tersisa (${remainingDays} hari lagi di periode ini)`
            : 'Total saldo kas tersedia (atur budget untuk menghitung jatah harian)'}
        </p>

        <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-white/15">
          <div>
            <div className="text-[11px] font-medium text-primary-100">Pemasukan hari ini</div>
            <div className="font-num text-base font-bold text-emerald-200 mt-0.5">
              {formatRupiah(todayStats.masuk)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-primary-100">Pengeluaran hari ini</div>
            <div className="font-num text-base font-bold text-rose-200 mt-0.5">
              {formatRupiah(todayStats.keluar)}
            </div>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary-300 transition-all duration-200"
            style={{ width: `${todayBudgetRatio}%` }}
          />
        </div>
        <p className="text-xs text-primary-100 mt-2">
          {todayStats.keluar === 0
            ? 'Belum ada pengeluaran tercatat hari ini.'
            : todayStats.keluar <= monthStats.dailyBudgetRemaining
              ? 'Pengeluaran hari ini masih berada dalam batas harian.'
              : 'Pengeluaran hari ini melampaui jatah harian.'}
        </p>
      </section>

      {/* Rhythm Break (R-05): Borderless Menu Utama directly on the calm canvas */}
      <section aria-label="Menu utama">
        <h2 className="text-sm font-bold text-primary-900 mb-3">Menu Utama</h2>
        <div className="grid grid-cols-4 gap-3">
          {MAIN_MENU.map((item) => {
            const Icon = item.icon
            const isChat = item.path === '/ai'
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex flex-col items-center gap-1.5 py-1 rounded-xl group"
              >
                <span
                  className={`w-14 h-14 rounded-xl flex items-center justify-center transition-colors ${
                    isChat
                      ? 'bg-primary-900 text-white group-hover:bg-primary-800'
                      : 'bg-primary-100 text-primary-700 group-hover:bg-primary-200'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-primary-900 text-center leading-tight">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Progres Pengeluaran (Flat bordered ledger panel) */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border">
        <div className="flex items-center gap-3.5 mb-5">
          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="23" fill="none" stroke="#DCE9FA" strokeWidth="5" />
              <circle
                cx="28"
                cy="28"
                r="23"
                fill="none"
                stroke="#1D5CC4"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 23}
                strokeDashoffset={2 * Math.PI * 23 * (1 - dayRingPct / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="text-[10px] font-semibold text-cashly-muted">Hari</span>
              <span className="font-num text-sm font-bold text-primary-900">{dayIndex}</span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-primary-900">Progres Pengeluaran</h2>
            <p className="text-xs text-cashly-muted">
              Hari {dayIndex} dari {totalDays}, proporsi {profile.persen_kebutuhan}/
              {profile.persen_keinginan}/{profile.persen_tabungan}
            </p>
          </div>
          <Link
            to="/budget"
            className="min-h-[44px] px-2 flex items-center text-xs font-semibold text-primary-500 hover:underline"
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
                    <span className="font-bold text-primary-900">{row.label}</span>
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
                  <span className="font-num font-bold text-primary-900">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-cashly-bg overflow-hidden">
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

      {/* Aktivitas Bulan Ini */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-base font-bold text-primary-900">Aktivitas Bulan Ini</h2>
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
              return <div key={`empty-${idx}`} className="min-h-[46px] rounded-lg bg-cashly-bg/50" />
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
                className={`min-h-[46px] rounded-lg p-1.5 flex flex-col justify-between text-left transition-colors border ${
                  isSelected
                    ? 'border-primary-500 bg-primary-100'
                    : isToday
                      ? 'border-primary-500 bg-primary-50'
                      : hasActivity
                        ? isPos
                          ? 'border-emerald-200 bg-emerald-50'
                          : 'border-cashly-border bg-primary-50/40'
                        : 'border-transparent bg-cashly-bg/60 hover:bg-primary-50'
                }`}
              >
                <span className="text-[11px] font-semibold text-primary-900 leading-none">
                  {cell.day}
                </span>
                {hasActivity && (
                  <span
                    className={`font-num text-[10px] font-bold leading-none truncate ${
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
          <div className="mt-4 pt-3.5 border-t border-cashly-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-primary-900">
                Catatan {formatDateHeading(selectedDay)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="min-h-[36px] px-2 text-xs text-primary-500 font-semibold hover:underline"
              >
                Tutup
              </button>
            </div>
            {selectedDayTransactions.length === 0 ? (
              <p className="text-xs text-cashly-muted">Tidak ada transaksi di tanggal ini.</p>
            ) : (
              <div className="divide-y divide-cashly-border">
                {selectedDayTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-primary-900 truncate">{tx.judul}</span>
                    <span
                      className={`font-num font-bold shrink-0 ${
                        tx.tipe === 'masuk'
                          ? 'text-cashly-income'
                          : tx.tipe === 'keluar'
                            ? 'text-cashly-expense'
                            : 'text-primary-700'
                      }`}
                    >
                      {tx.tipe === 'masuk' ? '+' : tx.tipe === 'keluar' ? '-' : ''}
                      {formatRupiah(tx.nominal)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Transaksi Terbaru (Hairline ledger rows, zero nested cards) */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-bold text-primary-900">Transaksi Terbaru</h2>
          <Link
            to="/transaksi"
            className="min-h-[44px] px-2 flex items-center text-xs font-semibold text-primary-500 hover:underline"
          >
            Lihat Semua
          </Link>
        </div>

        {recentTx.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm font-semibold text-primary-900">Belum ada transaksi tercatat</p>
            <p className="text-xs text-cashly-muted">
              Mulai catat pengeluaran atau pemasukan pertamamu lewat Chat AI.
            </p>
            <button
              type="button"
              onClick={() => navigate('/ai')}
              className="min-h-[44px] px-4 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold transition-colors"
            >
              Catat Lewat Chat
            </button>
          </div>
        ) : (
          <div className="divide-y divide-cashly-border">
            {recentTx.map((tx) => {
              const cat = categories.find((c) => c.id === tx.category_id)
              const wal = wallets.find((w) => w.id === tx.wallet_id)
              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl bg-cashly-bg border border-cashly-border flex items-center justify-center text-base shrink-0"
                      aria-hidden="true"
                    >
                      {tx.tipe === 'transfer' ? '⇄' : cat?.ikon || 'Rp'}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-primary-900 truncate">
                        {tx.judul}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-primary-50 text-primary-700 truncate">
                          {tx.tipe === 'transfer' ? 'Transfer' : cat?.nama || 'Lainnya'}
                        </span>
                        <span className="text-[11px] text-cashly-muted truncate">{wal?.nama}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-num text-sm font-bold ${
                        tx.tipe === 'masuk'
                          ? 'text-cashly-income'
                          : tx.tipe === 'keluar'
                            ? 'text-cashly-expense'
                            : 'text-primary-700'
                      }`}
                    >
                      {tx.tipe === 'masuk' ? '+' : tx.tipe === 'keluar' ? '-' : ''}
                      {formatRupiah(tx.nominal)}
                    </div>
                    <div className="text-[11px] text-cashly-muted">
                      {formatDateHeading(tx.tanggal)}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
