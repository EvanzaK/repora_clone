import React, { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronUp, PieChart, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import {
  formatRupiah,
  formatRupiahInput,
  getCurrentPeriodYM,
  getPeriodProgress,
  isDateInPeriod,
  parseRupiahInput,
} from '../lib/format'
import { Category, CategoryGroup } from '../types'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { CategoryBadgeIcon } from '../components/BrandMark'
import { SalaryAllocatorModal } from '../components/SalaryAllocatorModal'

const GROUPS: Array<{ key: Exclude<CategoryGroup, 'pemasukan'>; label: string }> = [
  { key: 'kebutuhan', label: 'Kebutuhan' },
  { key: 'keinginan', label: 'Keinginan' },
  { key: 'tabungan', label: 'Tabungan' },
]

export const BudgetPage: React.FC = () => {
  const {
    profile,
    categories,
    budgets,
    transactions,
    upsertBudget,
    updateProfile,
    addCategory,
    deleteCategory,
  } = useCashly()

  const ym = getCurrentPeriodYM()
  const period = getPeriodProgress(profile.awal_periode)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [ratioModal, setRatioModal] = useState(false)
  const [salaryModal, setSalaryModal] = useState(false)
  const [salaryToast, setSalaryToast] = useState('')
  const [catModal, setCatModal] = useState(false)
  const [newCatNama, setNewCatNama] = useState('')
  const [newCatGroup, setNewCatGroup] = useState<Exclude<CategoryGroup, 'pemasukan'>>('kebutuhan')
  const [kebutuhan, setKebutuhan] = useState(profile.persen_kebutuhan)
  const [keinginan, setKeinginan] = useState(profile.persen_keinginan)
  const [tabungan, setTabungan] = useState(profile.persen_tabungan)
  const [editCatId, setEditCatId] = useState<string | null>(null)
  const [editLimitVal, setEditLimitVal] = useState('')
  const [pageError, setPageError] = useState('')
  const [formError, setFormError] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const spentByCat = useMemo(() => {
    const map: Record<string, number> = {}
    for (const tx of transactions) {
      if (
        tx.tipe === 'keluar' &&
        isDateInPeriod(tx.tanggal, period.startISO, period.endISO) &&
        tx.category_id
      ) {
        map[tx.category_id] = (map[tx.category_id] || 0) + tx.nominal
      }
    }
    return map
  }, [transactions, period.startISO, period.endISO])

  const budgetByCat = useMemo(() => {
    const map: Record<string, number> = {}
    for (const b of budgets) {
      if (b.periode === ym) map[b.category_id] = b.batas
    }
    return map
  }, [budgets, ym])

  const overall = useMemo(() => {
    const totalLimit = Object.values(budgetByCat).reduce((s, v) => s + v, 0)
    const totalSpent = Object.values(spentByCat).reduce((s, v) => s + v, 0)
    const pct = totalLimit > 0 ? Math.min(100, Math.round((totalSpent / totalLimit) * 100)) : 0
    return { totalLimit, totalSpent, pct }
  }, [budgetByCat, spentByCat])

  const totalPersen = kebutuhan + keinginan + tabungan

  const saveRatios = async () => {
    if (totalPersen !== 100) return
    setFormError('')
    try {
      await updateProfile({
        persen_kebutuhan: kebutuhan,
        persen_keinginan: keinginan,
        persen_tabungan: tabungan,
      })
      setRatioModal(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan proporsi.')
    }
  }

  const saveCategoryBudget = async (catId: string) => {
    setPageError('')
    try {
      const val = parseRupiahInput(editLimitVal)
      await upsertBudget(catId, val, ym)
      setEditCatId(null)
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Gagal menyimpan batas budget.')
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!newCatNama.trim()) {
      setFormError('Masukkan nama kategori terlebih dahulu.')
      return
    }
    try {
      await addCategory({
        nama: newCatNama.trim(),
        ikon: 'Rp',
        tipe: 'keluar',
        kelompok: newCatGroup,
      })
      setNewCatNama('')
      setCatModal(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah kategori.')
    }
  }

  const ringStroke =
    overall.pct >= 100 ? '#EF4444' : overall.pct >= 80 ? '#D97706' : '#055A4B'

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-[22px] font-bold text-cashly-ink">Anggaran</h1>
          <p className="text-xs text-cashly-muted mt-0.5">
            Proporsi {profile.persen_kebutuhan}/{profile.persen_keinginan}/{profile.persen_tabungan}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSalaryModal(true)}
            className="h-9 px-3 rounded-full bg-primary-700 hover:bg-primary-800 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
          >
            <PieChart className="w-3.5 h-3.5" aria-hidden="true" />
            Bagi Gaji
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('')
              setKebutuhan(profile.persen_kebutuhan)
              setKeinginan(profile.persen_keinginan)
              setTabungan(profile.persen_tabungan)
              setRatioModal(true)
            }}
            className="h-9 px-3 rounded-full bg-primary-100 hover:bg-primary-200/70 text-xs font-semibold text-primary-700 flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Ubah %
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('')
              setCatModal(true)
            }}
            className="w-9 h-9 rounded-full emerald-fab text-white flex items-center justify-center transition-transform hover:scale-105"
            aria-label="Tambah kategori anggaran"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {salaryToast && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-cashly-income"
        >
          <span>{salaryToast}</span>
          <button
            type="button"
            onClick={() => setSalaryToast('')}
            className="text-[11px] underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Hero Donut Progress Card matching 06 - Anggaran v2 */}
      <section className="cashly-card p-6 flex flex-col items-center text-center">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="48" fill="none" stroke="#E8F7F2" strokeWidth="11" />
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke={ringStroke}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 48}
              strokeDashoffset={2 * Math.PI * 48 * (1 - overall.pct / 100)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-num text-[26px] font-bold text-cashly-ink leading-none">
              {overall.pct}%
            </span>
            <span className="text-[11px] text-cashly-muted mt-1">Terpakai</span>
          </div>
        </div>
        <div className="mt-4 font-num text-sm font-semibold text-cashly-ink">
          {formatRupiah(overall.totalSpent)}{' '}
          <span className="font-normal text-cashly-muted">
            / {formatRupiah(overall.totalLimit)}
          </span>
        </div>
      </section>

      {overall.pct >= 80 && (
        <div className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] px-4 py-3 flex items-center gap-3 text-xs font-semibold text-[#92400E]">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          <span>
            {overall.pct >= 100
              ? 'Penggunaan anggaran telah melewati batas periode ini.'
              : 'Penggunaan anggaran mendekati batas periode ini!'}
          </span>
        </div>
      )}

      {pageError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
        >
          {pageError}
        </div>
      )}

      {GROUPS.map((grp) => {
        const grpCats = categories.filter((c) => c.tipe === 'keluar' && c.kelompok === grp.key)
        const totalSpent = grpCats.reduce((s, c) => s + (spentByCat[c.id] || 0), 0)
        const totalLimit = grpCats.reduce((s, c) => s + (budgetByCat[c.id] || 0), 0)
        const grpPct = totalLimit > 0 ? Math.min(100, Math.round((totalSpent / totalLimit) * 100)) : 0
        const isCollapsed = Boolean(collapsed[grp.key])

        return (
          <section key={grp.key} className="cashly-card p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-heading text-sm font-semibold text-cashly-ink">{grp.label}</h2>
              <button
                type="button"
                aria-expanded={!isCollapsed}
                aria-label={`${isCollapsed ? 'Tampilkan' : 'Sembunyikan'} kategori ${grp.label}`}
                onClick={() => setCollapsed((p) => ({ ...p, [grp.key]: !p[grp.key] }))}
                className="w-9 h-9 -mr-1.5 rounded-full hover:bg-cashly-bg flex items-center justify-center text-cashly-muted"
              >
                {isCollapsed ? (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="h-2 rounded-full bg-[#EDF2F5] overflow-hidden mb-2">
              <div
                className={`h-full rounded-full ${
                  grpPct >= 100
                    ? 'bg-cashly-expense'
                    : grpPct >= 80
                      ? 'bg-amber-500'
                      : 'bg-primary-700'
                }`}
                style={{ width: `${grpPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-medium text-cashly-muted pb-3 border-b border-[#EDF2F5]">
              <span>Terpakai: {formatRupiah(totalSpent)}</span>
              <span>Batas: {formatRupiah(totalLimit)}</span>
            </div>

            {!isCollapsed && (
              <div className="divide-y divide-[#EDF2F5] mt-1">
                {grpCats.map((cat) => {
                  const spent = spentByCat[cat.id] || 0
                  const limit = budgetByCat[cat.id] || 0
                  const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0
                  const isEditing = editCatId === cat.id

                  return (
                    <div key={cat.id} className="py-3.5 flex items-center gap-3">
                      <CategoryBadgeIcon name={cat.nama} tipe="keluar" size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading font-semibold text-[13.5px] text-cashly-ink truncate">
                            {cat.nama}
                          </span>
                          <span className="font-num text-[13px] font-semibold text-cashly-ink shrink-0">
                            {formatRupiah(spent)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#EDF2F5] overflow-hidden my-1.5">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 100
                                ? 'bg-cashly-expense'
                                : pct >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-primary-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {isEditing ? (
                          <div className="flex items-center gap-2 mt-2">
                            <input
                              aria-label={`Batas bulanan ${cat.nama}`}
                              type="text"
                              inputMode="numeric"
                              value={editLimitVal}
                              onChange={(e) => setEditLimitVal(formatRupiahInput(e.target.value))}
                              className="w-32 min-h-[38px] px-2.5 rounded-xl border border-primary-400 font-num text-xs"
                              placeholder="500.000"
                            />
                            <button
                              type="button"
                              onClick={() => saveCategoryBudget(cat.id)}
                              className="min-h-[38px] px-3 rounded-xl bg-primary-700 text-white text-xs font-semibold"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditCatId(null)}
                              className="min-h-[38px] px-2 text-xs text-cashly-muted"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between text-xs text-cashly-muted">
                            <button
                              type="button"
                              onClick={() => {
                                setEditCatId(cat.id)
                                setEditLimitVal(limit > 0 ? formatRupiahInput(limit) : '')
                              }}
                              className="text-primary-700 font-semibold hover:underline py-1"
                            >
                              Ubah batas
                            </button>
                            <span className="font-num">dari {formatRupiah(limit)}</span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('')
                          setPendingDelete(cat)
                        }}
                        className="w-9 h-9 rounded-full text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
                        aria-label={`Hapus kategori ${cat.nama}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}

      <Modal open={ratioModal} title="Atur Proporsi Anggaran" onClose={() => setRatioModal(false)}>
        <div className="space-y-4">
          {[
            { id: 'r-keb', label: 'Kebutuhan', val: kebutuhan, set: setKebutuhan },
            { id: 'r-kei', label: 'Keinginan', val: keinginan, set: setKeinginan },
            { id: 'r-tab', label: 'Tabungan', val: tabungan, set: setTabungan },
          ].map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <label htmlFor={item.id} className="text-sm font-semibold text-cashly-ink w-24">
                {item.label}
              </label>
              <input
                id={item.id}
                type="range"
                min={0}
                max={100}
                step={5}
                value={item.val}
                onChange={(e) => item.set(Number(e.target.value))}
                className="flex-1 accent-[#055A4B]"
              />
              <span className="font-num font-bold text-sm w-12 text-right">{item.val}%</span>
            </div>
          ))}
          <div
            className={`text-xs font-semibold p-2.5 rounded-xl text-center border ${
              totalPersen === 100
                ? 'bg-primary-50 border-primary-200 text-primary-700'
                : 'bg-red-50 border-red-200 text-cashly-expense'
            }`}
          >
            Total: {totalPersen}% {totalPersen === 100 ? '(sesuai)' : '(harus tepat 100%)'}
          </div>
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
            >
              {formError}
            </div>
          )}
          <button
            type="button"
            onClick={saveRatios}
            disabled={totalPersen !== 100}
            className="w-full min-h-[48px] rounded-[14px] emerald-cta text-white font-heading font-semibold text-sm transition-all disabled:opacity-40"
          >
            Simpan Proporsi
          </button>
        </div>
      </Modal>

      <Modal open={catModal} title="Tambah Kategori Baru" onClose={() => setCatModal(false)}>
        <form onSubmit={handleAddCategory} className="space-y-3.5">
          <div>
            <label htmlFor="cat-nama" className="block text-xs font-semibold text-cashly-muted mb-1">
              Nama kategori
            </label>
            <input
              id="cat-nama"
              type="text"
              required
              placeholder="Contoh: Pendidikan, Olahraga"
              value={newCatNama}
              onChange={(e) => setNewCatNama(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-700 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="cat-grp" className="block text-xs font-semibold text-cashly-muted mb-1">
              Kelompok anggaran
            </label>
            <select
              id="cat-grp"
              value={newCatGroup}
              onChange={(e) => setNewCatGroup(e.target.value as Exclude<CategoryGroup, 'pemasukan'>)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
            >
              <option value="kebutuhan">Kebutuhan</option>
              <option value="keinginan">Keinginan</option>
              <option value="tabungan">Tabungan</option>
            </select>
          </div>
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
            >
              {formError}
            </div>
          )}
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-[14px] emerald-cta text-white font-heading font-semibold text-sm transition-all"
          >
            Simpan Kategori
          </button>
        </form>
      </Modal>

      <SalaryAllocatorModal
        open={salaryModal}
        onClose={() => setSalaryModal(false)}
        onApplied={(msg) => setSalaryToast(msg)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Kategori?"
        description={
          pendingDelete
            ? `Kategori "${pendingDelete.nama}" dan batas anggarannya akan dihapus. Transaksi lama tetap aman dan menjadi "Lainnya".`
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
            await deleteCategory(pendingDelete.id)
            setPendingDelete(null)
          } catch (err) {
            setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus kategori.')
          } finally {
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}
