import React, { useEffect, useMemo, useState } from 'react'
import { Lock, LockOpen, Plus, ShieldCheck, Trash2, Trophy } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { getPeriodProgress, isDateInPeriod } from '../lib/format'
import { AssetItem, AssetKind } from '../types'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PrivacyAmount } from '../components/PrivacyAmount'

const KIND_LABELS: Record<AssetKind, string> = {
  reksadana: 'Reksa Dana',
  saham: 'Saham',
  emas: 'Emas',
  crypto: 'Crypto',
  deposito: 'Deposito',
  aset_tetap: 'Aset Tetap',
  lainnya: 'Lainnya',
}

const LEVELS = [
  { name: 'Rintis', min: 0, nextTarget: 50_000_000 },
  { name: 'Stabil', min: 50_000_000, nextTarget: 250_000_000 },
  { name: 'Mapan', min: 250_000_000, nextTarget: 1_000_000_000 },
  { name: 'Bebas', min: 1_000_000_000, nextTarget: 5_000_000_000 },
]

export const AssetsPage: React.FC<{ onlyInvestments?: boolean }> = ({ onlyInvestments = false }) => {
  const {
    profile,
    wallets,
    walletBalances,
    assets,
    debts,
    transactions,
    privacyMode,
    togglePrivacyMode,
    addAsset,
    deleteAsset,
  } = useCashly()

  const [modalOpen, setModalOpen] = useState(false)
  const [nama, setNama] = useState('')
  const [jenis, setJenis] = useState<AssetKind>(onlyInvestments ? 'reksadana' : 'aset_tetap')
  const [nilaiModal, setNilaiModal] = useState('')
  const [nilaiKini, setNilaiKini] = useState('')
  const [likuid, setLikuid] = useState(onlyInvestments)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<AssetItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    setJenis(onlyInvestments ? 'reksadana' : 'aset_tetap')
    setLikuid(onlyInvestments)
    setFormError('')
  }, [onlyInvestments])

  const summary = useMemo(() => {
    const walletNet = wallets.reduce((s, w) => s + (walletBalances[w.id] || 0), 0)
    const liquidAssets = assets.filter((a) => a.likuid).reduce((s, a) => s + a.nilai_kini, 0)
    const fixedAssets = assets.filter((a) => !a.likuid).reduce((s, a) => s + a.nilai_kini, 0)
    const totalDebt = debts
      .filter((d) => d.arah === 'utang' && !d.lunas)
      .reduce((s, d) => s + d.sisa, 0)
    const netWorth = walletNet + liquidAssets + fixedAssets - totalDebt

    const period = getPeriodProgress(profile.awal_periode)
    const monthlyExpense = Math.max(
      1_500_000,
      transactions
        .filter((t) => t.tipe === 'keluar' && isDateInPeriod(t.tanggal, period.startISO, period.endISO))
        .reduce((s, t) => s + t.nominal, 0)
    )
    const liquidWalletCash = wallets
      .filter((w) => w.tipe !== 'kartu_kredit')
      .reduce((s, w) => s + Math.max(0, walletBalances[w.id] || 0), 0)
    const runwayMonths = (liquidWalletCash + liquidAssets) / monthlyExpense

    const level = [...LEVELS].reverse().find((l) => netWorth >= l.min) || LEVELS[0]
    const progressPct = Math.min(
      100,
      Math.max(0, Math.round(((netWorth - level.min) / (level.nextTarget - level.min)) * 100))
    )

    return {
      walletNet,
      liquidAssets,
      fixedAssets,
      totalDebt,
      netWorth,
      runwayMonths,
      level,
      progressPct,
    }
  }, [wallets, walletBalances, assets, debts, transactions, profile.awal_periode])

  const shownAssets = onlyInvestments ? assets.filter((a) => a.jenis !== 'aset_tetap') : assets

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const m = parseInt(nilaiModal.replace(/\D/g, ''), 10) || 0
    const k = parseInt(nilaiKini.replace(/\D/g, ''), 10) || m
    if (!nama.trim() || k <= 0) {
      setFormError('Isi nama aset dan nilai saat ini lebih dari Rp0.')
      return
    }
    setSaving(true)
    try {
      await addAsset({
        nama: nama.trim(),
        jenis,
        nilai_modal: m,
        nilai_kini: k,
        likuid: jenis !== 'aset_tetap' && likuid,
      })
      setNama('')
      setNilaiModal('')
      setNilaiKini('')
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan aset.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-bold text-primary-900">
              {onlyInvestments ? 'Investasi' : 'Aset'}
            </h1>
            <button
              type="button"
              onClick={togglePrivacyMode}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-cashly-muted hover:text-primary-900"
              aria-label={privacyMode ? 'Tampilkan nilai aset' : 'Sembunyikan nilai aset'}
            >
              {privacyMode ? (
                <Lock className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LockOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="text-xs text-cashly-muted">
            {onlyInvestments ? 'Pantau pertumbuhan portofoliomu.' : 'Tingkatkan kekayaan bersihmu.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
          aria-label={`Tambah ${onlyInvestments ? 'investasi' : 'aset'}`}
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Hero Kekayaan Bersih */}
      <section className="navy-ledger rounded-2xl p-5 text-white space-y-4">
        <div>
          <div className="text-xs font-semibold text-primary-100">
            {onlyInvestments ? 'Total Nilai Investasi' : 'Kekayaan Bersih'}
          </div>
          <div className="font-num text-3xl font-bold mt-1 min-h-[36px] flex items-center">
            <PrivacyAmount
              amount={
                onlyInvestments
                  ? shownAssets.reduce((s, a) => s + a.nilai_kini, 0)
                  : summary.netWorth
              }
              hidden={privacyMode}
              size="hero"
            />
          </div>
        </div>

        {!onlyInvestments && (
          <>
            <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-500 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-primary-100">
                  Ketahanan Dana Likuid
                </div>
                <div className="font-num text-base font-bold">
                  {privacyMode ? '••' : summary.runwayMonths.toFixed(1)}{' '}
                  <span className="text-xs font-normal text-primary-100">
                    bulan setara pengeluaran
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-primary-200" aria-hidden="true" />
                  <div>
                    <div className="text-[11px] text-primary-100">Level saat ini</div>
                    <div className="font-bold text-sm">{summary.level.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-primary-100">Target berikutnya</div>
                  <div className="font-num text-xs font-bold text-primary-100">
                    <PrivacyAmount amount={summary.level.nextTarget} hidden={privacyMode} size="sm" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-primary-100">
                <span>Progres ke level berikutnya</span>
                <span className="font-num font-bold">{summary.progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-300"
                  style={{ width: `${summary.progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/15">
              <div>
                <div className="text-[11px] text-primary-100">Dompet & Akun</div>
                <div className="font-num text-sm font-bold mt-0.5">
                  <PrivacyAmount amount={summary.walletNet} hidden={privacyMode} size="md" />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-primary-100">Aset Likuid</div>
                <div className="font-num text-sm font-bold mt-0.5">
                  <PrivacyAmount amount={summary.liquidAssets} hidden={privacyMode} size="md" />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-primary-100">Aset Tetap</div>
                <div className="font-num text-sm font-bold mt-0.5">
                  <PrivacyAmount amount={summary.fixedAssets} hidden={privacyMode} size="md" />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-rose-200">Utang Berjalan</div>
                <div className="font-num text-sm font-bold text-rose-200 mt-0.5">
                  <PrivacyAmount amount={-Math.abs(summary.totalDebt)} hidden={privacyMode} size="md" />
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Daftar Aset / Portofolio */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-primary-900">
          {onlyInvestments ? 'Portofolio Investasi' : 'Daftar Aset & Investasi'}
        </h2>
        {shownAssets.length === 0 ? (
          <div className="bg-white rounded-2xl p-7 border border-cashly-border text-center space-y-3">
            <p className="text-sm font-bold text-primary-900">
              Belum ada {onlyInvestments ? 'portofolio investasi' : 'aset'} tercatat
            </p>
            <p className="text-xs text-cashly-muted">
              Catat reksa dana, emas, deposito, atau aset tetap untuk menghitung kekayaan bersihmu.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="min-h-[44px] px-4 rounded-xl bg-primary-500 text-white text-xs font-semibold"
            >
              Tambah {onlyInvestments ? 'Investasi' : 'Aset'} Pertama
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-cashly-border divide-y divide-cashly-border">
            {shownAssets.map((a) => {
              const pnl = a.nilai_kini - a.nilai_modal
              const pnlPct = a.nilai_modal > 0 ? ((pnl / a.nilai_modal) * 100).toFixed(1) : '0.0'
              return (
                <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-primary-900 truncate">{a.nama}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-50 text-primary-700 border border-primary-200">
                        {KIND_LABELS[a.jenis]}
                      </span>
                      <span className="text-[11px] text-cashly-muted">
                        {a.likuid ? 'Likuid' : 'Tetap'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <div className="text-right">
                      <div className="font-num text-sm font-bold text-primary-900">
                        <PrivacyAmount amount={a.nilai_kini} hidden={privacyMode} size="md" />
                      </div>
                      <div
                        className={`font-num text-xs font-semibold ${
                          pnl >= 0 ? 'text-cashly-income' : 'text-cashly-expense'
                        }`}
                      >
                        {pnl >= 0 ? '+' : ''}
                        {pnlPct}% (<PrivacyAmount amount={pnl} hidden={privacyMode} showSign size="sm" />)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setPendingDelete(a)
                      }}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center transition-colors"
                      aria-label={`Hapus ${a.nama}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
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
        title={`Tambah ${onlyInvestments ? 'Investasi' : 'Aset'}`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label htmlFor="a-nama" className="block text-xs font-semibold text-cashly-muted mb-1">
              Nama aset atau instrumen
            </label>
            <input
              id="a-nama"
              type="text"
              required
              placeholder="Contoh: Reksa Dana Pasar Uang, Emas"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            />
          </div>
          <div>
            <label htmlFor="a-jenis" className="block text-xs font-semibold text-cashly-muted mb-1">
              Jenis
            </label>
            <select
              id="a-jenis"
              value={jenis}
              onChange={(e) => setJenis(e.target.value as AssetKind)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            >
              {Object.entries(KIND_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="a-modal" className="block text-xs font-semibold text-cashly-muted mb-1">
                Nilai modal (Rp)
              </label>
              <input
                id="a-modal"
                type="number"
                required
                value={nilaiModal}
                onChange={(e) => setNilaiModal(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num text-sm"
              />
            </div>
            <div>
              <label htmlFor="a-kini" className="block text-xs font-semibold text-cashly-muted mb-1">
                Nilai saat ini (Rp)
              </label>
              <input
                id="a-kini"
                type="number"
                required
                value={nilaiKini}
                onChange={(e) => setNilaiKini(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num text-sm"
              />
            </div>
          </div>
          {jenis !== 'aset_tetap' && (
            <label className="flex items-center gap-2.5 text-xs text-primary-900 min-h-[44px]">
              <input
                type="checkbox"
                checked={likuid}
                onChange={(e) => setLikuid(e.target.checked)}
                className="w-4 h-4 accent-primary-500"
              />
              Termasuk aset likuid (mudah dicairkan)
            </label>
          )}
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
            {saving ? 'Menyimpan...' : `Simpan ${onlyInvestments ? 'Investasi' : 'Aset'}`}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Hapus ${onlyInvestments ? 'Investasi' : 'Aset'}?`}
        description={
          pendingDelete
            ? `"${pendingDelete.nama}" akan dihapus permanen dari daftar kekayaan bersihmu.`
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
            await deleteAsset(pendingDelete.id)
            setPendingDelete(null)
          } catch (err) {
            setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus aset.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}
