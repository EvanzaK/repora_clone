import React, { useState } from 'react'
import { Calendar, Lock, LockOpen, Plus, Trash2 } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { formatDateReadable } from '../lib/format'
import { Goal } from '../types'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PrivacyAmount } from '../components/PrivacyAmount'

export const GoalsPage: React.FC = () => {
  const { goals, privacyMode, togglePrivacyMode, addGoal, updateGoal, deleteGoal } = useCashly()
  const [modalOpen, setModalOpen] = useState(false)
  const [nama, setNama] = useState('')
  const [ikon, setIkon] = useState('🎯')
  const [target, setTarget] = useState('')
  const [terkumpul, setTerkumpul] = useState('0')
  const [tanggalTarget, setTanggalTarget] = useState('2028-12-31')
  const [topupGoalId, setTopupGoalId] = useState<string | null>(null)
  const [topupAmount, setTopupAmount] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const tNum = parseInt(target.replace(/\D/g, ''), 10) || 0
    const kNum = parseInt(terkumpul.replace(/\D/g, ''), 10) || 0
    if (!nama.trim() || tNum <= 0) {
      setFormError('Isi nama goal dan target nominal lebih dari Rp0.')
      return
    }
    setSaving(true)
    try {
      await addGoal({
        nama: nama.trim(),
        ikon: ikon || '🎯',
        target: tNum,
        terkumpul: kNum,
        tanggal_target: tanggalTarget,
      })
      setNama('')
      setTarget('')
      setTerkumpul('0')
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan goal.')
    } finally {
      setSaving(false)
    }
  }

  const handleTopup = async (goalId: string) => {
    const goal = goals.find((g) => g.id === goalId)
    const addNum = parseInt(topupAmount.replace(/\D/g, ''), 10) || 0
    if (!goal || addNum <= 0) return
    try {
      await updateGoal(goalId, { terkumpul: goal.terkumpul + addNum })
      setTopupGoalId(null)
      setTopupAmount('')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah tabungan goal.')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-bold text-primary-900">Goals</h1>
            <button
              type="button"
              onClick={togglePrivacyMode}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-cashly-muted hover:text-primary-900"
              aria-label={privacyMode ? 'Tampilkan nominal goal' : 'Sembunyikan nominal goal'}
            >
              {privacyMode ? (
                <Lock className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LockOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="text-xs text-cashly-muted">Mimpi besar, mulai dari recehan.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
          aria-label="Buat goal baru"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="bg-white rounded-2xl p-7 border border-cashly-border text-center space-y-3">
          <p className="text-sm font-bold text-primary-900">Belum ada goal tabungan</p>
          <p className="text-xs text-cashly-muted">
            Buat target dana darurat, liburan, atau DP rumah untuk melihat kebutuhan nabung per bulan.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[44px] px-4 rounded-xl bg-primary-500 text-white text-xs font-semibold"
          >
            Buat Goal Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map((g) => {
            const pct = g.target > 0 ? Math.min(100, Math.round((g.terkumpul / g.target) * 100)) : 0
            const remaining = Math.max(0, g.target - g.terkumpul)
            const monthsLeft = g.tanggal_target
              ? Math.max(
                  1,
                  Math.ceil(
                    (new Date(g.tanggal_target).getTime() - Date.now()) / (30 * 86_400_000)
                  )
                )
              : 12
            const monthlyRec = Math.ceil(remaining / monthsLeft)

            return (
              <article
                key={g.id}
                className="bg-white rounded-2xl p-5 border border-cashly-border space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl bg-cashly-bg border border-cashly-border flex items-center justify-center text-xl shrink-0"
                      aria-hidden="true"
                    >
                      {g.ikon}
                    </div>
                    <div>
                      <h2 className="font-bold text-base text-primary-900">{g.nama}</h2>
                      <div className="flex items-center gap-1 text-xs text-cashly-muted mt-0.5">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Target {formatDateReadable(g.tanggal_target)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('')
                      setPendingDelete(g)
                    }}
                    className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-xl text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center transition-colors"
                    aria-label={`Hapus goal ${g.nama}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                      <circle cx="32" cy="32" r="26" fill="none" stroke="#DCE9FA" strokeWidth="6" />
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        fill="none"
                        stroke="#1D5CC4"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 26}
                        strokeDashoffset={2 * Math.PI * 26 * (1 - pct / 100)}
                      />
                    </svg>
                    <span className="absolute font-num text-xs font-bold text-primary-900">
                      {pct}%
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-num text-lg font-bold text-primary-900 truncate">
                      <PrivacyAmount amount={g.terkumpul} hidden={privacyMode} size="lg" />
                    </div>
                    <div className="font-num text-xs text-cashly-muted flex items-center gap-1">
                      <span>dari</span>
                      <PrivacyAmount amount={g.target} hidden={privacyMode} size="sm" />
                    </div>
                    {remaining > 0 && (
                      <div className="text-xs text-primary-700 font-medium mt-1 flex items-center gap-1 flex-wrap">
                        <span>Perlu sisihkan</span>
                        <PrivacyAmount amount={monthlyRec} hidden={privacyMode} size="sm" />
                        <span>/bulan</span>
                      </div>
                    )}
                  </div>
                </div>

                {topupGoalId === g.id ? (
                  <div className="flex items-center gap-2 pt-3 border-t border-cashly-border">
                    <input
                      aria-label={`Nominal tambahan untuk ${g.nama}`}
                      type="number"
                      placeholder="Nominal tambah (Rp)"
                      value={topupAmount}
                      onChange={(e) => setTopupAmount(e.target.value)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-primary-300 font-num text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleTopup(g.id)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-primary-500 text-white text-xs font-semibold"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setTopupGoalId(null)}
                      className="min-h-[44px] px-2 text-xs text-cashly-muted"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-cashly-border flex justify-end">
                    <button
                      type="button"
                      onClick={() => setTopupGoalId(g.id)}
                      className="min-h-[44px] px-2 text-xs font-semibold text-primary-500 hover:underline"
                    >
                      + Tambah Tabungan Goal
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} title="Buat Goal Baru" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div className="grid grid-cols-4 gap-2.5">
            <div className="min-w-0">
              <label htmlFor="g-ikon" className="block text-xs font-semibold text-cashly-muted mb-1">
                Simbol
              </label>
              <input
                id="g-ikon"
                type="text"
                value={ikon}
                onChange={(e) => setIkon(e.target.value)}
                className="w-full h-[44px] px-2 rounded-xl border border-cashly-border bg-cashly-bg text-center text-base focus:border-primary-500 focus:bg-white"
              />
            </div>
            <div className="col-span-3 min-w-0">
              <label htmlFor="g-nama" className="block text-xs font-semibold text-cashly-muted mb-1">
                Nama goal
              </label>
              <input
                id="g-nama"
                type="text"
                required
                placeholder="Contoh: Dana Darurat"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full h-[44px] px-3.5 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="g-target" className="block text-xs font-semibold text-cashly-muted mb-1">
              Target nominal (Rp)
            </label>
            <input
              id="g-target"
              type="number"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="50000000"
              className="w-full h-[44px] px-3.5 rounded-xl border border-cashly-border bg-cashly-bg font-num font-bold text-sm focus:border-primary-500 focus:bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="g-kumpul" className="block text-xs font-semibold text-cashly-muted mb-1">
                Sudah terkumpul
              </label>
              <input
                id="g-kumpul"
                type="number"
                value={terkumpul}
                onChange={(e) => setTerkumpul(e.target.value)}
                className="block w-full min-w-0 max-w-full box-border h-[44px] px-3.5 rounded-xl border border-cashly-border bg-cashly-bg font-num text-sm focus:border-primary-500 focus:bg-white"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="g-tgl" className="block text-xs font-semibold text-cashly-muted mb-1">
                Target tanggal
              </label>
              <div className="relative w-full min-w-0 overflow-hidden rounded-xl">
                <input
                  id="g-tgl"
                  type="date"
                  value={tanggalTarget}
                  onChange={(e) => setTanggalTarget(e.target.value)}
                  className="date-input-field pl-3.5 pr-10 rounded-xl border border-cashly-border bg-cashly-bg text-sm text-primary-900 focus:border-primary-500 focus:bg-white"
                />
                <Calendar
                  className="w-4 h-4 text-cashly-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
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
            {saving ? 'Menyimpan...' : 'Simpan Goal'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Goal?"
        description={
          pendingDelete
            ? `Target "${pendingDelete.nama}" akan dihapus permanen. Transaksi di dompetmu tidak ikut terhapus.`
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
            await deleteGoal(pendingDelete.id)
            setPendingDelete(null)
          } catch (err) {
            setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus goal.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}
