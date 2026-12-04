import React, { useEffect, useState } from 'react'
import { Calendar, Play, Plus, Power, Trash2 } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { formatDateReadable, formatRupiah, getTodayISO } from '../lib/format'
import { RecurringRule, TransactionType } from '../types'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'

export const AutomationPage: React.FC = () => {
  const {
    recurringRules,
    wallets,
    categories,
    profile,
    privacyMode,
    addRecurring,
    toggleRecurring,
    runRecurringNow,
    deleteRecurring,
  } = useCashly()

  const [modalOpen, setModalOpen] = useState(false)
  const [nama, setNama] = useState('')
  const [tipe, setTipe] = useState<TransactionType>('keluar')
  const [nominal, setNominal] = useState('')
  const [walletId, setWalletId] = useState(profile.dompet_default_id || wallets[0]?.id || '')
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '')
  const [frekuensi, setFrekuensi] = useState<'harian' | 'mingguan' | 'bulanan'>('bulanan')
  const [tanggalBerikutnya, setTanggalBerikutnya] = useState(getTodayISO())
  const [ranNotice, setRanNotice] = useState('')
  const [pageError, setPageError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<RecurringRule | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const filteredCats = categories.filter((c) => c.tipe === (tipe === 'masuk' ? 'masuk' : 'keluar'))

  useEffect(() => {
    if (!walletId || !wallets.some((w) => w.id === walletId)) {
      setWalletId(profile.dompet_default_id || wallets[0]?.id || '')
    }
  }, [wallets, profile.dompet_default_id, walletId, modalOpen])

  useEffect(() => {
    if (filteredCats.length > 0 && !filteredCats.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCats[0].id)
    }
  }, [tipe, categories, categoryId, filteredCats])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const num = parseInt(nominal.replace(/\D/g, ''), 10) || 0
    if (!nama.trim()) {
      setFormError('Masukkan nama jadwal terlebih dahulu.')
      return
    }
    if (num <= 0) {
      setFormError('Nominal harus lebih dari Rp0.')
      return
    }
    if (!walletId) {
      setFormError('Tambahkan minimal satu dompet dulu di menu Dompet.')
      return
    }
    setSaving(true)
    try {
      await addRecurring({
        nama: nama.trim(),
        tipe,
        nominal: num,
        wallet_id: walletId,
        category_id: tipe === 'transfer' ? null : categoryId || null,
        frekuensi,
        tanggal_berikutnya: tanggalBerikutnya,
        aktif: true,
      })
      setNama('')
      setNominal('')
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan automasi.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (id: string) => {
    setPageError('')
    try {
      await toggleRecurring(id)
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal mengubah status automasi.')
    }
  }

  const handleRun = async (id: string, ruleName: string) => {
    setPageError('')
    try {
      await runRecurringNow(id)
      setRanNotice(`"${ruleName}" berhasil dicatat ke daftar Transaksi.`)
      setTimeout(() => setRanNotice(''), 3500)
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal mencatat transaksi automasi.')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary-900">Automasi</h1>
          <p className="text-xs text-cashly-muted mt-0.5">
            Atur jadwal transaksi berulang seperti gaji, sewa, dan tagihan rutin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
          aria-label="Tambah jadwal automasi"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {ranNotice && (
        <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-cashly-income">
          {ranNotice}
        </div>
      )}

      {pageError && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
          {pageError}
        </div>
      )}

      {recurringRules.length === 0 ? (
        <div className="bg-white rounded-2xl p-7 border border-cashly-border text-center space-y-2.5">
          <p className="text-sm font-bold text-primary-900">Belum ada aturan berulang</p>
          <p className="text-xs text-cashly-muted">
            Tambahkan jadwal rutin agar kamu tidak lupa mencatat tagihan bulanan.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[44px] px-4 rounded-xl bg-primary-500 text-white text-xs font-semibold"
          >
            Buat Automasi Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {recurringRules.map((rule) => {
            const wal = wallets.find((w) => w.id === rule.wallet_id)
            return (
              <article
                key={rule.id}
                className={`bg-white rounded-2xl p-4 border border-cashly-border transition-opacity ${
                  rule.aktif ? '' : 'opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-bold text-sm text-primary-900">{rule.nama}</h2>
                      <span className="text-[11px] font-semibold capitalize px-1.5 py-0.5 rounded-md bg-primary-50 text-primary-700 border border-primary-200">
                        {rule.frekuensi}
                      </span>
                    </div>
                    <div className="text-xs text-cashly-muted flex items-center gap-1.5 mt-1">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Berikutnya {formatDateReadable(rule.tanggal_berikutnya)} ({wal?.nama})
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-num text-sm font-bold shrink-0 ${
                      rule.tipe === 'masuk' ? 'text-cashly-income' : 'text-cashly-expense'
                    }`}
                  >
                    {rule.tipe === 'masuk' ? '+' : '-'}
                    {formatRupiah(rule.nominal, privacyMode)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-cashly-border">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggle(rule.id)}
                      aria-pressed={rule.aktif}
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                        rule.aktif
                          ? 'bg-emerald-50 border-emerald-200 text-cashly-income'
                          : 'bg-cashly-bg border-cashly-border text-cashly-muted'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" aria-hidden="true" />
                      {rule.aktif ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setPendingDelete(rule)
                      }}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center transition-colors"
                      aria-label={`Hapus automasi ${rule.nama}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRun(rule.id, rule.nama)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    Catat Sekarang
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} title="Tambah Automasi" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label htmlFor="rec-nama" className="block text-xs font-semibold text-cashly-muted mb-1">
              Nama jadwal
            </label>
            <input
              id="rec-nama"
              type="text"
              required
              placeholder="Contoh: Bayar Kos, Langganan Wifi"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-tipe" className="block text-xs font-semibold text-cashly-muted mb-1">
                Tipe
              </label>
              <select
                id="rec-tipe"
                value={tipe}
                onChange={(e) => setTipe(e.target.value as TransactionType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              >
                <option value="keluar">Pengeluaran</option>
                <option value="masuk">Pemasukan</option>
              </select>
            </div>
            <div>
              <label htmlFor="rec-freq" className="block text-xs font-semibold text-cashly-muted mb-1">
                Frekuensi
              </label>
              <select
                id="rec-freq"
                value={frekuensi}
                onChange={(e) => setFrekuensi(e.target.value as any)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              >
                <option value="harian">Harian</option>
                <option value="mingguan">Mingguan</option>
                <option value="bulanan">Bulanan</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rec-nom" className="block text-xs font-semibold text-cashly-muted mb-1">
              Nominal (Rp)
            </label>
            <input
              id="rec-nom"
              type="number"
              required
              placeholder="250000"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num font-bold"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="rec-wal" className="block text-xs font-semibold text-cashly-muted mb-1">
                Dompet
              </label>
              <select
                id="rec-wal"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              >
                {wallets.length === 0 ? (
                  <option value="">Belum ada dompet</option>
                ) : (
                  wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nama}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="rec-cat" className="block text-xs font-semibold text-cashly-muted mb-1">
                Kategori
              </label>
              <select
                id="rec-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              >
                {filteredCats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rec-date" className="block text-xs font-semibold text-cashly-muted mb-1">
              Jadwal berikutnya
            </label>
            <input
              id="rec-date"
              type="date"
              value={tanggalBerikutnya}
              onChange={(e) => setTanggalBerikutnya(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            />
          </div>
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {formError}
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Automasi'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Jadwal Automasi?"
        description={
          pendingDelete
            ? `Jadwal "${pendingDelete.nama}" akan dihapus. Transaksi yang sudah tercatat sebelumnya tetap tersimpan.`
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
            await deleteRecurring(pendingDelete.id)
            setPendingDelete(null)
          } catch (err) {
            setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus automasi.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}
