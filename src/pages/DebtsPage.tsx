import React, { useEffect, useState } from 'react'
import { Calendar, CheckCircle2, Plus, Trash2 } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { formatDateReadable, offsetDaysISO } from '../lib/format'
import { DebtItem } from '../types'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PrivacyAmount } from '../components/PrivacyAmount'

export const DebtsPage: React.FC = () => {
  const { debts, wallets, profile, privacyMode, addDebt, payDebt, deleteDebt } = useCashly()
  const [tab, setTab] = useState<'utang' | 'piutang'>('utang')
  const [modalOpen, setModalOpen] = useState(false)
  const [pihak, setPihak] = useState('')
  const [total, setTotal] = useState('')
  const [jatuhTempo, setJatuhTempo] = useState(offsetDaysISO(30))
  const [catatan, setCatatan] = useState('')

  const [payingId, setPayingId] = useState<string | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payWalletId, setPayWalletId] = useState(profile.dompet_default_id || wallets[0]?.id || '')
  const [payError, setPayError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<DebtItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    if (!payWalletId || !wallets.some((w) => w.id === payWalletId)) {
      setPayWalletId(profile.dompet_default_id || wallets[0]?.id || '')
    }
  }, [wallets, profile.dompet_default_id, payWalletId])

  const list = debts.filter((d) => d.arah === tab)
  const totalRemaining = list.filter((d) => !d.lunas).reduce((s, d) => s + d.sisa, 0)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const num = parseInt(total.replace(/\D/g, ''), 10) || 0
    if (!pihak.trim() || num <= 0) {
      setFormError('Isi nama pihak dan total nominal lebih dari Rp0.')
      return
    }
    setSaving(true)
    try {
      await addDebt({
        pihak: pihak.trim(),
        arah: tab,
        total: num,
        sisa: num,
        jatuh_tempo: jatuhTempo,
        catatan: catatan.trim(),
        lunas: false,
      })
      setPihak('')
      setTotal('')
      setCatatan('')
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan catatan.')
    } finally {
      setSaving(false)
    }
  }

  const handlePay = async (id: string) => {
    setPayError('')
    const num = parseInt(payAmount.replace(/\D/g, ''), 10) || 0
    if (num <= 0) {
      setPayError('Masukkan nominal pembayaran lebih dari Rp0.')
      return
    }
    if (!payWalletId) {
      setPayError('Tambahkan minimal satu dompet dulu di menu Dompet.')
      return
    }
    try {
      await payDebt(id, num, payWalletId)
      setPayingId(null)
      setPayAmount('')
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Gagal mencatat pembayaran.')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary-900">Utang & Piutang</h1>
          <p className="text-xs text-cashly-muted mt-0.5">
            Pembayaran cicilan otomatis tercatat ke daftar transaksi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
          aria-label={`Tambah ${tab}`}
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-cashly-border">
        <button
          type="button"
          onClick={() => setTab('utang')}
          className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
            tab === 'utang' ? 'bg-primary-900 text-white' : 'text-cashly-muted hover:text-primary-900'
          }`}
        >
          Saya Berutang
        </button>
        <button
          type="button"
          onClick={() => setTab('piutang')}
          className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
            tab === 'piutang'
              ? 'bg-primary-900 text-white'
              : 'text-cashly-muted hover:text-primary-900'
          }`}
        >
          Piutang (Orang Pinjam)
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-cashly-border flex items-center justify-between">
        <span className="text-xs font-semibold text-cashly-muted">
          Total sisa {tab === 'utang' ? 'utang' : 'piutang'}
        </span>
        <span
          className={`font-num text-lg font-bold ${
            tab === 'utang' ? 'text-cashly-expense' : 'text-cashly-income'
          }`}
        >
          <PrivacyAmount amount={totalRemaining} hidden={privacyMode} size="lg" />
        </span>
      </div>

      <div className="space-y-3">
        {list.length === 0 ? (
          <div className="bg-white rounded-2xl p-7 border border-cashly-border text-center space-y-2.5">
            <p className="text-sm font-bold text-primary-900">Tidak ada catatan {tab}</p>
            <p className="text-xs text-cashly-muted">
              Tambahkan jika ingin melacak jatuh tempo dan riwayat cicilan.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="min-h-[44px] px-4 rounded-xl bg-primary-500 text-white text-xs font-semibold"
            >
              Catat {tab === 'utang' ? 'Utang' : 'Piutang'}
            </button>
          </div>
        ) : (
          list.map((d) => {
            const paidPct = d.total > 0 ? Math.round(((d.total - d.sisa) / d.total) * 100) : 100
            return (
              <article
                key={d.id}
                className="bg-white rounded-2xl p-4 border border-cashly-border space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-primary-900 flex items-center gap-2">
                      <span>{d.pihak}</span>
                      {d.lunas && (
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-cashly-income inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Lunas
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-cashly-muted flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Jatuh tempo {formatDateReadable(d.jatuh_tempo)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('')
                      setPendingDelete(d)
                    }}
                    className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-xl text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center transition-colors"
                    aria-label={`Hapus catatan ${d.pihak}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-cashly-muted">Sisa tagihan</span>
                  <span className="font-num font-bold text-primary-900 inline-flex items-center gap-1.5">
                    <PrivacyAmount amount={d.sisa} hidden={privacyMode} size="sm" />
                    <span>/</span>
                    <PrivacyAmount amount={d.total} hidden={privacyMode} size="sm" />
                  </span>
                </div>

                <div className="h-1.5 rounded-full bg-cashly-bg overflow-hidden">
                  <div className="h-full bg-primary-500 rounded-full" style={{ width: `${paidPct}%` }} />
                </div>

                {!d.lunas &&
                  (payingId === d.id ? (
                    <div className="pt-3 border-t border-cashly-border space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          aria-label={`Nominal pembayaran ${d.pihak}`}
                          type="number"
                          placeholder="Nominal bayar"
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          className="min-h-[44px] px-3 rounded-xl border border-primary-300 font-num text-xs"
                        />
                        <select
                          aria-label="Dompet pembayaran"
                          value={payWalletId}
                          onChange={(e) => setPayWalletId(e.target.value)}
                          className="min-h-[44px] px-2.5 rounded-xl border border-cashly-border text-xs"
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
                      {payError && (
                        <div role="alert" className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
                          {payError}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handlePay(d.id)}
                          className="flex-1 min-h-[44px] rounded-xl bg-primary-500 text-white text-xs font-semibold"
                        >
                          Konfirmasi Pembayaran
                        </button>
                        <button
                          type="button"
                          onClick={() => setPayingId(null)}
                          className="min-h-[44px] px-3 text-xs text-cashly-muted"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPayingId(d.id)
                          setPayAmount(String(d.sisa))
                        }}
                        className="min-h-[44px] px-2 text-xs font-semibold text-primary-500 hover:underline"
                      >
                        Catat Pembayaran
                      </button>
                    </div>
                  ))}
              </article>
            )
          })
        )}
      </div>

      <Modal
        open={modalOpen}
        title={`Tambah ${tab === 'utang' ? 'Utang' : 'Piutang'}`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label htmlFor="d-pihak" className="block text-xs font-semibold text-cashly-muted mb-1">
              Nama pihak atau cicilan
            </label>
            <input
              id="d-pihak"
              type="text"
              required
              placeholder="Contoh: Cicilan Laptop, Talangan Tiket"
              value={pihak}
              onChange={(e) => setPihak(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            />
          </div>
          <div>
            <label htmlFor="d-total" className="block text-xs font-semibold text-cashly-muted mb-1">
              Total nominal (Rp)
            </label>
            <input
              id="d-total"
              type="number"
              required
              placeholder="1000000"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num font-bold"
            />
          </div>
          <div>
            <label htmlFor="d-tempo" className="block text-xs font-semibold text-cashly-muted mb-1">
              Jatuh tempo
            </label>
            <input
              id="d-tempo"
              type="date"
              value={jatuhTempo}
              onChange={(e) => setJatuhTempo(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            />
          </div>
          <div>
            <label htmlFor="d-cat" className="block text-xs font-semibold text-cashly-muted mb-1">
              Catatan (opsional)
            </label>
            <input
              id="d-cat"
              type="text"
              placeholder="Detail tambahan"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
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
            {saving ? 'Menyimpan...' : 'Simpan Catatan'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Hapus Catatan ${pendingDelete?.arah === 'piutang' ? 'Piutang' : 'Utang'}?`}
        description={
          pendingDelete
            ? `Catatan atas nama "${pendingDelete.pihak}" akan dihapus permanen.`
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
            await deleteDebt(pendingDelete.id)
            setPendingDelete(null)
          } catch (err) {
            setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus catatan.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}
