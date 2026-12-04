import React, { useMemo, useState } from 'react'
import { Download, Lock, LockOpen, Plus, Search, Trash2 } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import {
  formatDateHeading,
  formatRupiah,
  getPeriodProgress,
  getTodayISO,
  isDateInPeriod,
  offsetDaysISO,
} from '../lib/format'
import { ManualTxModal } from '../components/ManualTxModal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Transaction } from '../types'

export const TransactionsPage: React.FC = () => {
  const {
    profile,
    transactions,
    wallets,
    categories,
    privacyMode,
    togglePrivacyMode,
    deleteTransaction,
    exportTransactionsCSV,
  } = useCashly()

  const [query, setQuery] = useState('')
  const [timeFilter, setTimeFilter] = useState<'semua' | 'bulan' | '7hari' | 'hari'>('semua')
  const [walletFilter, setWalletFilter] = useState('semua')
  const [catFilter, setCatFilter] = useState('semua')
  const [typeFilter, setTypeFilter] = useState<'semua' | 'keluar' | 'masuk' | 'transfer'>('semua')
  const [manualOpen, setManualOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const hasActiveFilter =
    query.trim() !== '' ||
    timeFilter !== 'semua' ||
    walletFilter !== 'semua' ||
    catFilter !== 'semua' ||
    typeFilter !== 'semua'

  const period = getPeriodProgress(profile.awal_periode)

  const filtered = useMemo(() => {
    const today = getTodayISO()
    const weekAgo = offsetDaysISO(-7)

    return transactions.filter((tx) => {
      if (timeFilter === 'hari' && tx.tanggal !== today) return false
      if (timeFilter === '7hari' && tx.tanggal < weekAgo) return false
      if (timeFilter === 'bulan' && !isDateInPeriod(tx.tanggal, period.startISO, period.endISO))
        return false
      if (
        walletFilter !== 'semua' &&
        tx.wallet_id !== walletFilter &&
        tx.wallet_tujuan_id !== walletFilter
      )
        return false
      if (catFilter !== 'semua' && tx.category_id !== catFilter) return false
      if (typeFilter !== 'semua' && tx.tipe !== typeFilter) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        const cat = categories.find((c) => c.id === tx.category_id)?.nama.toLowerCase() || ''
        const wal = wallets.find((w) => w.id === tx.wallet_id)?.nama.toLowerCase() || ''
        if (
          !tx.judul.toLowerCase().includes(q) &&
          !tx.catatan.toLowerCase().includes(q) &&
          !cat.includes(q) &&
          !wal.includes(q)
        ) {
          return false
        }
      }
      return true
    })
  }, [transactions, timeFilter, walletFilter, catFilter, typeFilter, query, categories, wallets])

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const tx of filtered) {
      const list = map.get(tx.tanggal) || []
      list.push(tx)
      map.set(tx.tanggal, list)
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filtered])

  const resetFilters = () => {
    setQuery('')
    setTimeFilter('semua')
    setWalletFilter('semua')
    setCatFilter('semua')
    setTypeFilter('semua')
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-bold text-primary-900">Transaksi</h1>
            <button
              type="button"
              onClick={togglePrivacyMode}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-cashly-muted hover:text-primary-900"
              aria-label={privacyMode ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
            >
              {privacyMode ? (
                <Lock className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LockOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="text-xs text-cashly-muted">Uangmu lari ke mana aja?</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportTransactionsCSV}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-cashly-border flex items-center justify-center text-primary-900 hover:bg-primary-50 transition-colors"
            aria-label="Ekspor transaksi ke CSV"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
            aria-label="Tambah transaksi manual"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <label htmlFor="tx-search" className="sr-only">
          Cari catatan transaksi
        </label>
        <Search
          className="w-4 h-4 text-cashly-muted absolute left-3.5 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          id="tx-search"
          type="text"
          placeholder="Cari judul, kategori, atau dompet..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-cashly-border text-sm focus:border-primary-500"
        />
      </div>

      {/* Filters (rounded-lg, not uniform pills) */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <select
          aria-label="Filter waktu"
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value as any)}
          className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-primary-900"
        >
          <option value="semua">Semua Waktu</option>
          <option value="bulan">Bulan Ini</option>
          <option value="7hari">7 Hari Terakhir</option>
          <option value="hari">Hari Ini</option>
        </select>

        <select
          aria-label="Filter dompet"
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-primary-900"
        >
          <option value="semua">Semua Dompet</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.nama}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter kategori"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-primary-900"
        >
          <option value="semua">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nama}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tipe transaksi"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className="shrink-0 min-h-[44px] px-3 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-primary-900"
        >
          <option value="semua">Semua Tipe</option>
          <option value="keluar">Pengeluaran</option>
          <option value="masuk">Pemasukan</option>
          <option value="transfer">Transfer</option>
        </select>
      </div>

      {/* Grouped Ledger */}
      {grouped.length === 0 ? (
        <div className="bg-white rounded-2xl p-7 border border-cashly-border text-center space-y-2.5">
          <p className="text-sm font-bold text-primary-900">
            {hasActiveFilter ? 'Tidak ada transaksi yang cocok dengan filter' : 'Belum ada transaksi tercatat'}
          </p>
          <p className="text-xs text-cashly-muted">
            {hasActiveFilter
              ? 'Atur ulang filter pencarian untuk melihat catatan lainnya.'
              : 'Tambahkan transaksi pertamamu secara manual atau melalui Chat AI.'}
          </p>
          <div className="pt-1">
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-4 rounded-xl bg-primary-100 text-primary-700 text-xs font-semibold"
              >
                Reset Semua Filter
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setManualOpen(true)}
                className="min-h-[44px] px-4 rounded-xl bg-primary-500 text-white text-xs font-semibold"
              >
                Catat Transaksi Pertama
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([date, list]) => {
            const subtotal = list.reduce(
              (s, tx) =>
                s + (tx.tipe === 'masuk' ? tx.nominal : tx.tipe === 'keluar' ? -tx.nominal : 0),
              0
            )
            return (
              <section key={date} className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-cashly-muted">
                    {formatDateHeading(date)}
                  </h2>
                  <span className="font-num text-xs font-semibold text-cashly-muted">
                    {formatRupiah(subtotal, privacyMode, true)}
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-cashly-border divide-y divide-cashly-border">
                  {list.map((tx) => {
                    const cat = categories.find((c) => c.id === tx.category_id)
                    const wal = wallets.find((w) => w.id === tx.wallet_id)
                    const walTo = tx.wallet_tujuan_id
                      ? wallets.find((w) => w.id === tx.wallet_tujuan_id)
                      : null
                    return (
                      <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl bg-cashly-bg border border-cashly-border flex items-center justify-center text-base shrink-0"
                            aria-hidden="true"
                          >
                            {tx.tipe === 'transfer' ? '⇄' : cat?.ikon || 'Rp'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-primary-900 truncate">
                              {tx.judul}
                            </div>
                            <div className="flex items-center flex-wrap gap-1.5 mt-1">
                              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-cashly-bg text-primary-700 border border-cashly-border">
                                {tx.tipe === 'transfer'
                                  ? `${wal?.nama || ''} ke ${walTo?.nama || ''}`
                                  : cat?.nama || 'Lainnya'}
                              </span>
                              {tx.tipe !== 'transfer' && (
                                <span className="text-[11px] text-cashly-muted">{wal?.nama}</span>
                              )}
                            </div>
                            {tx.catatan && tx.catatan !== tx.judul && (
                              <p className="text-xs text-cashly-muted truncate mt-0.5">
                                {tx.catatan}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`font-num text-sm font-bold ${
                              tx.tipe === 'masuk'
                                ? 'text-cashly-income'
                                : tx.tipe === 'keluar'
                                  ? 'text-cashly-expense'
                                  : 'text-primary-700'
                            }`}
                          >
                            {tx.tipe === 'masuk' ? '+' : tx.tipe === 'keluar' ? '-' : ''}
                            {formatRupiah(tx.nominal, privacyMode)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('')
                              setPendingDelete(tx)
                            }}
                            className="min-w-[44px] min-h-[44px] rounded-xl text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center transition-colors"
                            aria-label={`Hapus transaksi ${tx.judul}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <ManualTxModal open={manualOpen} onClose={() => setManualOpen(false)} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Transaksi?"
        description={
          pendingDelete
            ? `Transaksi "${pendingDelete.judul}" senilai ${formatRupiah(pendingDelete.nominal, privacyMode)} akan dihapus permanen dan saldo dompet akan disesuaikan.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        loading={deleting}
        error={deleteError}
        onCancel={() => {
          setPendingDelete(null)
          setDeleteError('')
        }}
        onConfirm={async () => {
          if (!pendingDelete) return
          setDeleting(true)
          setDeleteError('')
          try {
            await deleteTransaction(pendingDelete.id)
            setPendingDelete(null)
          } catch (err) {
            setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus transaksi.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}
