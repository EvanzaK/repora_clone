import React, { useState } from 'react'
import {
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { Wallet, WalletType } from '../types'
import { ManualTxModal } from '../components/ManualTxModal'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PrivacyAmount } from '../components/PrivacyAmount'

const TYPE_LABELS: Record<WalletType, string> = {
  bank: 'Bank',
  ewallet: 'E-Wallet',
  tunai: 'Tunai',
  kartu_kredit: 'Kartu Kredit',
}

export const WalletsPage: React.FC = () => {
  const {
    wallets,
    walletBalances,
    profile,
    privacyMode,
    togglePrivacyMode,
    addWallet,
    updateWallet,
    deleteWallet,
    updateProfile,
  } = useCashly()

  const [modalOpen, setModalOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [editing, setEditing] = useState<Wallet | null>(null)

  const [nama, setNama] = useState('')
  const [tipe, setTipe] = useState<WalletType>('bank')
  const [saldoAwal, setSaldoAwal] = useState('0')
  const [parentId, setParentId] = useState('')
  const [ikon, setIkon] = useState('Rp')
  const [saveError, setSaveError] = useState('')
  const [confirmDeleteWallet, setConfirmDeleteWallet] = useState<Wallet | null>(null)
  const [deletingWallet, setDeletingWallet] = useState(false)
  const [deleteWalletError, setDeleteWalletError] = useState('')
  const [saving, setSaving] = useState(false)

  const savingsWallets = wallets.filter((w) => w.tipe !== 'kartu_kredit')
  const creditWallets = wallets.filter((w) => w.tipe === 'kartu_kredit')

  const totalSavings = savingsWallets.reduce((s, w) => s + (walletBalances[w.id] || 0), 0)
  const totalCredit = creditWallets.reduce((s, w) => s + (walletBalances[w.id] || 0), 0)

  const openAdd = () => {
    setEditing(null)
    setNama('')
    setTipe('bank')
    setSaldoAwal('0')
    setParentId('')
    setIkon('🏦')
    setSaveError('')
    setModalOpen(true)
  }

  const openEdit = (w: Wallet) => {
    setEditing(w)
    setNama(w.nama)
    setTipe(w.tipe)
    setSaldoAwal(String(w.saldo_awal))
    setParentId(w.parent_id || '')
    setIkon(w.ikon)
    setSaveError('')
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')
    if (!nama.trim()) {
      setSaveError('Nama dompet tidak boleh kosong.')
      return
    }
    const num = parseInt(saldoAwal.replace(/[^\d-]/g, ''), 10) || 0

    setSaving(true)
    try {
      if (editing) {
        await updateWallet(editing.id, {
          nama: nama.trim(),
          tipe,
          saldo_awal: num,
          parent_id: parentId || null,
          ikon,
        })
      } else {
        await addWallet({
          nama: nama.trim(),
          tipe,
          saldo_awal: tipe === 'kartu_kredit' && num > 0 ? -num : num,
          parent_id: parentId || null,
          ikon,
          warna: tipe === 'kartu_kredit' ? '#0F2747' : '#1D5CC4',
        })
      }
      setModalOpen(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan dompet ke database.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-bold text-primary-900">Dompet</h1>
            <button
              type="button"
              onClick={togglePrivacyMode}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-cashly-muted hover:text-primary-900"
              aria-label={privacyMode ? 'Tampilkan saldo dompet' : 'Sembunyikan saldo dompet'}
            >
              {privacyMode ? (
                <Lock className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LockOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="text-xs text-cashly-muted">Atur semua sumber uang dan kantong tabunganmu.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTransferOpen(true)}
            className="min-h-[44px] px-3 rounded-xl bg-white text-primary-700 font-semibold text-xs flex items-center gap-1.5 border border-cashly-border hover:bg-primary-50 transition-colors"
          >
            <Repeat className="w-4 h-4" aria-hidden="true" />
            Transfer
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
            aria-label="Tambah dompet baru"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Saldo & Tabungan */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-cashly-muted">
            Saldo & Tabungan
          </h2>
          <span className="font-num text-sm font-bold text-primary-700">
            <PrivacyAmount amount={totalSavings} hidden={privacyMode} size="md" />
          </span>
        </div>

        {savingsWallets.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 border border-cashly-border text-center space-y-2.5">
            <p className="text-sm font-semibold text-primary-900">Belum ada dompet tercatat</p>
            <p className="text-xs text-cashly-muted">
              Tambahkan rekening bank, e-wallet, atau kas tunai untuk mulai mencatat.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="min-h-[44px] px-4 rounded-xl bg-primary-500 text-white text-xs font-semibold"
            >
              Tambah Dompet Pertama
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-cashly-border divide-y divide-cashly-border">
            {savingsWallets.map((w) => {
              const bal = walletBalances[w.id] || 0
              const isDefault = profile.dompet_default_id === w.id
              const parent = w.parent_id ? wallets.find((p) => p.id === w.parent_id) : null
              return (
                <div key={w.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl bg-cashly-bg border border-cashly-border flex items-center justify-center text-lg shrink-0"
                      aria-hidden="true"
                    >
                      {w.ikon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-primary-900 truncate">{w.nama}</span>
                        {isDefault && (
                          <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-100 text-primary-700">
                            Default AI
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-cashly-muted">
                        {TYPE_LABELS[w.tipe]}
                        {parent ? ` / Kantong ${parent.nama}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-num text-sm font-bold text-primary-900">
                      <PrivacyAmount amount={bal} hidden={privacyMode} size="md" />
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(w)}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-cashly-muted hover:text-primary-900 hover:bg-cashly-bg flex items-center justify-center transition-colors"
                      aria-label={`Ubah dompet ${w.nama}`}
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Kartu Kredit & Cicilan */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-cashly-muted">
            Kartu Kredit & Cicilan
          </h2>
          <span className="font-num text-sm font-bold text-cashly-expense">
            <PrivacyAmount amount={totalCredit} hidden={privacyMode} size="md" />
          </span>
        </div>

        {creditWallets.length === 0 ? (
          <div className="bg-white rounded-2xl p-5 border border-dashed border-cashly-border text-xs text-cashly-muted text-center">
            Tidak ada kartu kredit terdaftar. Tambah kartu jika ingin memantau tagihan bulanan.
          </div>
        ) : (
          <div className="space-y-2.5">
            {creditWallets.map((w) => {
              const bal = walletBalances[w.id] || 0
              return (
                <div
                  key={w.id}
                  className="bg-primary-900 rounded-2xl p-4 text-white flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center text-lg shrink-0"
                      aria-hidden="true"
                    >
                      {w.ikon}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">{w.nama}</div>
                      <div className="text-xs text-primary-100">Kartu Kredit (Liabilitas)</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-num text-sm font-bold">
                      <PrivacyAmount amount={bal} hidden={privacyMode} size="md" />
                    </span>
                    <button
                      type="button"
                      onClick={() => openEdit(w)}
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                      aria-label={`Ubah kartu ${w.nama}`}
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Dompet' : 'Tambah Dompet atau Kantong'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-4 gap-2">
            <div>
              <label htmlFor="w-ikon" className="block text-xs font-semibold text-cashly-muted mb-1">
                Simbol
              </label>
              <input
                id="w-ikon"
                type="text"
                value={ikon}
                onChange={(e) => setIkon(e.target.value)}
                className="w-full min-h-[44px] px-2 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-center text-base"
              />
            </div>
            <div className="col-span-3">
              <label htmlFor="w-nama" className="block text-xs font-semibold text-cashly-muted mb-1">
                Nama dompet
              </label>
              <input
                id="w-nama"
                type="text"
                required
                placeholder="Contoh: BCA, GoPay, Dana Darurat"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="w-tipe" className="block text-xs font-semibold text-cashly-muted mb-1">
                Tipe
              </label>
              <select
                id="w-tipe"
                value={tipe}
                onChange={(e) => setTipe(e.target.value as WalletType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              >
                <option value="bank">Bank</option>
                <option value="ewallet">E-Wallet</option>
                <option value="tunai">Tunai</option>
                <option value="kartu_kredit">Kartu Kredit</option>
              </select>
            </div>
            <div>
              <label htmlFor="w-parent" className="block text-xs font-semibold text-cashly-muted mb-1">
                Kantong dari
              </label>
              <select
                id="w-parent"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              >
                <option value="">Dompet Utama</option>
                {savingsWallets
                  .filter((w) => w.id !== editing?.id)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nama}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="w-saldo" className="block text-xs font-semibold text-cashly-muted mb-1">
              Saldo awal atau penyesuaian (Rp)
            </label>
            <input
              id="w-saldo"
              type="number"
              value={saldoAwal}
              onChange={(e) => setSaldoAwal(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num font-bold text-base"
            />
            <p className="text-[11px] text-cashly-muted mt-1">
              Untuk kartu kredit, masukkan angka negatif untuk tagihan berjalan (mis. -500000).
            </p>
          </div>

          {editing && (
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={async () => {
                  setSaveError('')
                  try {
                    await updateProfile({ dompet_default_id: editing.id })
                    setModalOpen(false)
                  } catch (err) {
                    setSaveError(err instanceof Error ? err.message : 'Gagal mengatur dompet default.')
                  }
                }}
                className="min-h-[44px] text-xs font-semibold text-primary-500 hover:underline"
              >
                Jadikan dompet default AI
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteWalletError('')
                  setConfirmDeleteWallet(editing)
                }}
                className="min-h-[44px] px-2 text-xs font-semibold text-cashly-expense flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Hapus
              </button>
            </div>
          )}

          {saveError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              Gagal menyimpan: {saveError}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Dompet'}
          </button>
        </form>
      </Modal>

      <ManualTxModal
        open={transferOpen}
        initialType="transfer"
        onClose={() => setTransferOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteWallet)}
        title="Hapus Dompet?"
        description={
          confirmDeleteWallet
            ? `Dompet "${confirmDeleteWallet.nama}" akan dihapus permanen. Dompet yang masih memiliki riwayat transaksi tidak dapat dihapus.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        loading={deletingWallet}
        error={deleteWalletError}
        onCancel={() => {
          setConfirmDeleteWallet(null)
          setDeleteWalletError('')
        }}
        onConfirm={async () => {
          if (!confirmDeleteWallet) return
          setDeletingWallet(true)
          setDeleteWalletError('')
          try {
            await deleteWallet(confirmDeleteWallet.id)
            setConfirmDeleteWallet(null)
            setModalOpen(false)
          } catch (err) {
            setDeleteWalletError(err instanceof Error ? err.message : 'Gagal menghapus dompet.')
          } finally {
            setDeletingWallet(false)
          }
        }}
      />
    </div>
  )
}
