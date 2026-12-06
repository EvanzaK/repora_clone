import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useCashly } from '../context/CashlyContext'
import { ReportRangeOption } from '../types'
import {
  formatRupiah,
  getPeriodProgress,
  getTodayISO,
  isDateInPeriod,
} from '../lib/format'

const PIE_COLORS = ['#023938', '#055A4B', '#10B981', '#5CC1A3', '#94C5B8', '#D97706', '#EF4444']
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function formatLocalISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatAxisRupiah(value: number): string {
  const abs = Math.abs(value)
  if (abs === 0) return '0'
  if (abs >= 1_000_000_000) {
    return `${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }
  if (abs >= 1_000_000) {
    return `${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`
  }
  if (abs >= 1_000) {
    return `${Math.round(abs / 1_000)}rb`
  }
  return String(abs)
}

export const ReportsPage: React.FC = () => {
  const { profile, transactions, categories, reportRange, setReportRange } = useCashly()
  const [activeRange, setActiveRange] = useState<ReportRangeOption>(reportRange)

  useEffect(() => {
    setActiveRange(reportRange)
  }, [reportRange])

  const rangeInfo = useMemo(() => {
    const todayISO = getTodayISO()
    if (activeRange === 'mingguan') {
      const endDate = new Date(`${todayISO}T00:00:00`)
      const startDate = new Date(endDate)
      startDate.setDate(endDate.getDate() - 6)
      return {
        startISO: formatLocalISO(startDate),
        endISO: todayISO,
        label: '7 hari terakhir',
        summaryTitle: 'Selisih Bersih 7 Hari',
        chartTitle: 'Arus kas 7 hari terakhir',
        chartSub: 'Perbandingan pemasukan dan pengeluaran harian',
        expenseTitle: 'Kategori Terbesar',
        emptyText: 'Belum ada transaksi dalam 7 hari terakhir.',
      }
    }
    if (activeRange === 'tahunan') {
      const year = todayISO.slice(0, 4)
      return {
        startISO: `${year}-01-01`,
        endISO: `${year}-12-31`,
        label: `Tahun ${year}`,
        summaryTitle: `Selisih Bersih ${year}`,
        chartTitle: `Arus kas bulanan ${year}`,
        chartSub: `Perbandingan pemasukan dan pengeluaran sepanjang ${year}`,
        expenseTitle: 'Kategori Terbesar',
        emptyText: `Belum ada transaksi di tahun ${year}.`,
      }
    }
    const period = getPeriodProgress(profile.awal_periode)
    return {
      startISO: period.startISO,
      endISO: period.endISO,
      label: period.label,
      summaryTitle: 'Selisih Bersih Periode Ini',
      chartTitle: 'Arus kas harian',
      chartSub: `Perbandingan harian periode ${period.label}`,
      expenseTitle: 'Kategori Terbesar',
      emptyText: `Belum ada transaksi di periode ${period.label}.`,
    }
  }, [activeRange, profile.awal_periode])

  const report = useMemo(() => {
    const scopedTx = transactions.filter((t) =>
      isDateInPeriod(t.tanggal, rangeInfo.startISO, rangeInfo.endISO)
    )
    const totalIn = scopedTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)
    const totalOut = scopedTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)
    const diff = totalIn - totalOut
    const savingRatio = totalIn > 0 ? Math.max(0, Math.round((diff / totalIn) * 100)) : 0

    const catMap = new Map<string, number>()
    for (const tx of scopedTx) {
      if (tx.tipe !== 'keluar') continue
      const name = categories.find((c) => c.id === tx.category_id)?.nama || 'Lainnya'
      catMap.set(name, (catMap.get(name) || 0) + tx.nominal)
    }
    const categoryData = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    const hasCashflowTx = scopedTx.some((t) => t.tipe !== 'transfer')
    let seriesData: Array<{ key: string; label: string; masuk: number; keluar: number }> = []

    if (hasCashflowTx) {
      if (activeRange === 'tahunan') {
        const year = rangeInfo.startISO.slice(0, 4)
        const monthTotals = Array.from({ length: 12 }, (_, idx) => ({
          key: `${year}-${String(idx + 1).padStart(2, '0')}`,
          label: MONTH_SHORT[idx],
          masuk: 0,
          keluar: 0,
        }))
        for (const tx of scopedTx) {
          if (tx.tipe === 'transfer') continue
          const monthIdx = Math.max(0, Math.min(11, Number(tx.tanggal.slice(5, 7)) - 1))
          if (tx.tipe === 'masuk') monthTotals[monthIdx].masuk += tx.nominal
          else monthTotals[monthIdx].keluar += tx.nominal
        }

        // Show clean 6-month half-year window when activity is within one half, or all 12 months if spanning both halves
        const hasFirstHalf = monthTotals.slice(0, 6).some((m) => m.masuk > 0 || m.keluar > 0)
        const hasSecondHalf = monthTotals.slice(6, 12).some((m) => m.masuk > 0 || m.keluar > 0)
        if (hasFirstHalf && !hasSecondHalf) {
          seriesData = monthTotals.slice(0, 6)
        } else if (!hasFirstHalf && hasSecondHalf) {
          seriesData = monthTotals.slice(6, 12)
        } else {
          seriesData = monthTotals
        }
      } else if (activeRange === 'mingguan') {
        const dayMap = new Map<string, { key: string; label: string; masuk: number; keluar: number }>()
        const start = new Date(`${rangeInfo.startISO}T00:00:00`)
        for (let i = 0; i < 7; i++) {
          const d = new Date(start)
          d.setDate(start.getDate() + i)
          const iso = formatLocalISO(d)
          dayMap.set(iso, {
            key: iso,
            label: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
            masuk: 0,
            keluar: 0,
          })
        }
        for (const tx of scopedTx) {
          if (tx.tipe === 'transfer') continue
          const cur = dayMap.get(tx.tanggal)
          if (!cur) continue
          if (tx.tipe === 'masuk') cur.masuk += tx.nominal
          else cur.keluar += tx.nominal
        }
        seriesData = Array.from(dayMap.values())
      } else {
        const crossMonth = rangeInfo.startISO.slice(0, 7) !== rangeInfo.endISO.slice(0, 7)
        const dayMap = new Map<string, { key: string; label: string; masuk: number; keluar: number }>()
        for (const tx of scopedTx) {
          if (tx.tipe === 'transfer') continue
          const label = crossMonth
            ? `${tx.tanggal.slice(8, 10)}/${tx.tanggal.slice(5, 7)}`
            : tx.tanggal.slice(8, 10)
          const cur = dayMap.get(tx.tanggal) || { key: tx.tanggal, label, masuk: 0, keluar: 0 }
          if (tx.tipe === 'masuk') cur.masuk += tx.nominal
          else cur.keluar += tx.nominal
          dayMap.set(tx.tanggal, cur)
        }
        seriesData = Array.from(dayMap.values()).sort((a, b) => a.key.localeCompare(b.key))
      }
    }

    return { totalIn, totalOut, diff, savingRatio, categoryData, seriesData }
  }, [transactions, categories, rangeInfo.startISO, rangeInfo.endISO, activeRange])

  const handleRangeChange = (next: ReportRangeOption) => {
    setActiveRange(next)
    setReportRange(next)
  }

  const barWidth = report.seriesData.length > 8 ? 8 : 14

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-[22px] font-bold text-cashly-ink">Laporan</h1>
          <p className="text-xs text-cashly-muted mt-0.5">Ringkasan arus kas {rangeInfo.label}</p>
        </div>
        <div
          className="inline-flex p-1 rounded-full bg-white border border-[#EDF2F5] shadow-card shrink-0"
          role="group"
          aria-label="Rentang laporan"
        >
          {(
            [
              { value: 'mingguan', label: 'Minggu' },
              { value: 'bulanan', label: 'Bulan' },
              { value: 'tahunan', label: 'Tahun' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={activeRange === opt.value}
              onClick={() => handleRangeChange(opt.value)}
              className={`h-8 px-3 rounded-full text-xs font-semibold transition-colors ${
                activeRange === opt.value
                  ? 'bg-primary-900 text-white'
                  : 'text-cashly-muted hover:text-cashly-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Obsidian-Emerald Summary Card */}
      <section className="emerald-hero rounded-[22px] p-5 text-white space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#A4D8CA]">Total Pemasukan</div>
            <div className="font-num text-xl font-bold mt-0.5 flex items-center gap-1.5">
              <span className="w-6 h-6 rounded-full bg-[#10B981]/25 inline-flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#6EE7B7]" aria-hidden="true" />
              </span>
              {formatRupiah(report.totalIn)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#A4D8CA]">Rasio Tabungan</div>
            <div className="font-num text-xl font-bold text-[#6EE7B7] mt-0.5">
              {report.savingRatio}%
            </div>
          </div>
        </div>

        <div className="h-px bg-white/15" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#A4D8CA]">Total Pengeluaran</div>
            <div className="font-num text-xl font-bold mt-0.5 flex items-center gap-1.5">
              <span className="w-6 h-6 rounded-full bg-rose-400/20 inline-flex items-center justify-center">
                <ArrowDownRight className="w-3.5 h-3.5 text-rose-300" aria-hidden="true" />
              </span>
              {formatRupiah(report.totalOut)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#A4D8CA]">{rangeInfo.summaryTitle}</div>
            <div className="font-num text-base font-bold mt-0.5">
              {formatRupiah(report.diff, false, true)}
            </div>
          </div>
        </div>
      </section>

      {/* Precision Bar Chart */}
      <section className="cashly-card p-5">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="font-heading text-[15px] font-semibold text-cashly-ink">
              {rangeInfo.chartTitle}
            </h2>
            <p className="text-xs text-cashly-muted mt-0.5">{rangeInfo.chartSub}</p>
          </div>
        </div>

        {report.seriesData.length > 0 && (
          <div className="flex items-center gap-4 mb-4 text-[11.5px] font-medium text-cashly-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#055A4B]" aria-hidden="true" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5CC1A3]" aria-hidden="true" />
              Pengeluaran
            </span>
          </div>
        )}

        {report.seriesData.length === 0 ? (
          <div className="py-6 text-center space-y-2.5">
            <p className="text-xs text-cashly-muted">{rangeInfo.emptyText}</p>
            <Link
              to="/ai"
              className="inline-flex items-center min-h-[42px] px-4 rounded-xl bg-primary-100 text-primary-700 text-xs font-semibold"
            >
              Catat Transaksi Lewat Chat
            </Link>
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.seriesData}
                barGap={4}
                barCategoryGap="28%"
                margin={{ top: 8, right: 6, left: -6, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="#EDF2F5" strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: '#64748B', fontWeight: 500 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickCount={5}
                  tickFormatter={formatAxisRupiah}
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  width={42}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(232, 247, 242, 0.55)', radius: 8 }}
                  formatter={(value: number) => formatRupiah(value)}
                  contentStyle={{
                    borderRadius: 14,
                    borderColor: '#E6EEF0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                    fontSize: 12,
                    padding: '8px 12px',
                  }}
                />
                <Bar
                  dataKey="masuk"
                  name="Pemasukan"
                  fill="#055A4B"
                  radius={[6, 6, 0, 0]}
                  barSize={barWidth}
                  maxBarSize={16}
                />
                <Bar
                  dataKey="keluar"
                  name="Pengeluaran"
                  fill="#5CC1A3"
                  radius={[6, 6, 0, 0]}
                  barSize={barWidth}
                  maxBarSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Donut Chart + Category Breakdown */}
      <section className="cashly-card p-5">
        <h2 className="font-heading text-[15px] font-semibold text-cashly-ink mb-0.5">
          {rangeInfo.expenseTitle}
        </h2>
        <p className="text-xs text-cashly-muted mb-3">Urutan kategori dari nominal tertinggi</p>
        {report.categoryData.length === 0 ? (
          <p className="text-xs text-cashly-muted text-center py-6">
            Belum ada pengeluaran tercatat di {rangeInfo.label}.
          </p>
        ) : (
          <>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={report.categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={54}
                    outerRadius={84}
                    paddingAngle={2}
                  >
                    {report.categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatRupiah(value)}
                    contentStyle={{
                      borderRadius: 14,
                      borderColor: '#E6EEF0',
                      boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="divide-y divide-[#EDF2F5] mt-2">
              {report.categoryData.map((item, idx) => {
                const pct = report.totalOut > 0 ? Math.round((item.value / report.totalOut) * 100) : 0
                return (
                  <div key={item.name} className="flex items-center justify-between py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="font-heading font-semibold text-cashly-ink">{item.name}</span>
                    </div>
                    <span className="font-num font-semibold text-cashly-ink">
                      {formatRupiah(item.value)}{' '}
                      <span className="text-cashly-muted font-normal">({pct}%)</span>
                    </span>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
