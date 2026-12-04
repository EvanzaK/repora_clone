import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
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
  formatCompactRupiah,
  formatRupiah,
  getPeriodProgress,
  getTodayISO,
  isDateInPeriod,
} from '../lib/format'

const PIE_COLORS = ['#0F2747', '#1D5CC4', '#157A52', '#8A5300', '#4A5B73', '#C82832', '#4982DF']
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function formatLocalISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const ReportsPage: React.FC = () => {
  const { profile, transactions, categories, privacyMode, reportRange, setReportRange } = useCashly()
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
        summaryTitle: 'Selisih Bersih 7 Hari Terakhir',
        chartTitle: 'Bagaimana arus kas 7 hari terakhir?',
        chartSub: 'Perbandingan harian selama seminggu terakhir',
        expenseTitle: 'Ke mana pengeluaran terbesar minggu ini?',
        emptyText: 'Belum ada transaksi dalam 7 hari terakhir.',
      }
    }
    if (activeRange === 'tahunan') {
      const year = todayISO.slice(0, 4)
      return {
        startISO: `${year}-01-01`,
        endISO: `${year}-12-31`,
        label: `Tahun ${year}`,
        summaryTitle: `Selisih Bersih Tahun ${year}`,
        chartTitle: `Bagaimana arus kas tiap bulan di ${year}?`,
        chartSub: `Perbandingan pemasukan dan pengeluaran sepanjang ${year}`,
        expenseTitle: `Ke mana pengeluaran terbesar di ${year}?`,
        emptyText: `Belum ada transaksi di tahun ${year}.`,
      }
    }
    const period = getPeriodProgress(profile.awal_periode)
    return {
      startISO: period.startISO,
      endISO: period.endISO,
      label: period.label,
      summaryTitle: 'Selisih Bersih Periode Ini',
      chartTitle: 'Bagaimana arus kas masuk dan keluar tiap hari?',
      chartSub: `Perbandingan harian sepanjang periode ${period.label}`,
      expenseTitle: 'Ke mana pengeluaran terbesar bulan ini?',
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

    let seriesData: Array<{ key: string; label: string; masuk: number; keluar: number }> = []

    if (activeRange === 'tahunan') {
      const monthMap = new Map<string, { key: string; label: string; masuk: number; keluar: number }>()
      for (const tx of scopedTx) {
        if (tx.tipe === 'transfer') continue
        const ym = tx.tanggal.slice(0, 7)
        const monthIdx = Math.max(0, Math.min(11, Number(tx.tanggal.slice(5, 7)) - 1))
        const cur = monthMap.get(ym) || { key: ym, label: MONTH_SHORT[monthIdx], masuk: 0, keluar: 0 }
        if (tx.tipe === 'masuk') cur.masuk += tx.nominal
        else cur.keluar += tx.nominal
        monthMap.set(ym, cur)
      }
      seriesData = Array.from(monthMap.values()).sort((a, b) => a.key.localeCompare(b.key))
    } else {
      const crossMonth = rangeInfo.startISO.slice(0, 7) !== rangeInfo.endISO.slice(0, 7)
      const dayMap = new Map<string, { key: string; label: string; masuk: number; keluar: number }>()
      for (const tx of scopedTx) {
        if (tx.tipe === 'transfer') continue
        const label =
          crossMonth || activeRange === 'mingguan'
            ? `${tx.tanggal.slice(8, 10)}/${tx.tanggal.slice(5, 7)}`
            : tx.tanggal.slice(8, 10)
        const cur = dayMap.get(tx.tanggal) || { key: tx.tanggal, label, masuk: 0, keluar: 0 }
        if (tx.tipe === 'masuk') cur.masuk += tx.nominal
        else cur.keluar += tx.nominal
        dayMap.set(tx.tanggal, cur)
      }
      seriesData = Array.from(dayMap.values()).sort((a, b) => a.key.localeCompare(b.key))
    }

    return { totalIn, totalOut, diff, savingRatio, categoryData, seriesData }
  }, [transactions, categories, rangeInfo.startISO, rangeInfo.endISO, activeRange])

  const handleRangeChange = (next: ReportRangeOption) => {
    setActiveRange(next)
    setReportRange(next)
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary-900">Laporan</h1>
          <p className="text-xs text-cashly-muted mt-0.5">Ringkasan arus kas {rangeInfo.label}</p>
        </div>
        <div
          className="inline-flex p-0.5 rounded-xl bg-white border border-cashly-border shrink-0"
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
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                activeRange === opt.value
                  ? 'bg-primary-500 text-white'
                  : 'text-cashly-muted hover:text-primary-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Single consolidated summary table */}
      <section className="bg-white rounded-2xl border border-cashly-border overflow-hidden">
        <div className="p-4 bg-primary-900 text-white flex items-center justify-between">
          <div>
            <div className="text-xs text-primary-100">{rangeInfo.summaryTitle}</div>
            <div className="font-num text-2xl font-bold mt-0.5">
              {formatRupiah(report.diff, privacyMode, true)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-primary-100">Rasio Tabungan</div>
            <div className="font-num text-2xl font-bold mt-0.5">{report.savingRatio}%</div>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-cashly-border">
          <div className="p-4">
            <div className="text-xs text-cashly-muted">Total Pemasukan</div>
            <div className="font-num text-base font-bold text-cashly-income mt-0.5">
              {formatRupiah(report.totalIn, privacyMode)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-cashly-muted">Total Pengeluaran</div>
            <div className="font-num text-base font-bold text-cashly-expense mt-0.5">
              {formatRupiah(report.totalOut, privacyMode)}
            </div>
          </div>
        </div>
      </section>

      {/* Question-driven chart 1 */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border">
        <h2 className="text-sm font-bold text-primary-900 mb-1">{rangeInfo.chartTitle}</h2>
        <p className="text-xs text-cashly-muted mb-3">{rangeInfo.chartSub}</p>
        {report.seriesData.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-cashly-muted">{rangeInfo.emptyText}</p>
            <Link
              to="/ai"
              className="inline-flex items-center min-h-[44px] px-4 rounded-xl bg-primary-100 text-primary-700 text-xs font-semibold"
            >
              Catat Transaksi Lewat Chat
            </Link>
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.seriesData}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4A5B73' }} />
                <YAxis
                  tickFormatter={(v) => formatCompactRupiah(v)}
                  tick={{ fontSize: 10, fill: '#4A5B73' }}
                  width={48}
                />
                <Tooltip
                  formatter={(value: number) => formatRupiah(value, privacyMode)}
                  contentStyle={{ borderRadius: 12, borderColor: '#DCE6F2', fontSize: 12 }}
                />
                <Bar dataKey="masuk" name="Pemasukan" fill="#157A52" radius={[4, 4, 0, 0]} />
                <Bar dataKey="keluar" name="Pengeluaran" fill="#1D5CC4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Question-driven chart 2 */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border">
        <h2 className="text-sm font-bold text-primary-900 mb-1">{rangeInfo.expenseTitle}</h2>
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
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {report.categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatRupiah(value, privacyMode)}
                    contentStyle={{ borderRadius: 12, borderColor: '#DCE6F2', fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="divide-y divide-cashly-border mt-2">
              {report.categoryData.map((item, idx) => {
                const pct = report.totalOut > 0 ? Math.round((item.value / report.totalOut) * 100) : 0
                return (
                  <div key={item.name} className="flex items-center justify-between py-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-primary-900">{item.name}</span>
                    </div>
                    <span className="font-num font-bold text-primary-900">
                      {formatRupiah(item.value, privacyMode)}{' '}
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
