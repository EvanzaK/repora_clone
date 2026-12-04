import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { formatRupiah, getCurrentPeriodYM, getPeriodProgress, isDateInPeriod } from '../lib/format'
import { Category, CategoryGroup } from '../types'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'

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
    privacyMode,
    upsertBudget,
    updateProfile,
    addCategory,
    deleteCategory,
  } = useCashly()

  const ym = getCurrentPeriodYM()
  const period = getPeriodProgress(profile.awal_periode)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [ratioModal, setRatioModal] = useState(false)
  const [catModal, setCatModal] = useState(false)
  const [newCatNama, setNewCatNama] = useState('')
  const [newCatIkon, setNewCatIkon] = useState('🏷️')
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
      const val = parseInt(editLimitVal.replace(/\D/g, ''), 10) || 0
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
        ikon: newCatIkon.trim() || '🏷️',
        tipe: 'keluar',
        kelompok: newCatGroup,
      })
      setNewCatNama('')
      setNewCatIkon('🏷️')
      setCatModal(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah kategori.')
    }
  }

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-primary-900">Budget</h1>
          <p className="text-xs text-cashly-muted mt-0.5">
            Proporsi {profile.persen_kebutuhan}% Kebutuhan, {profile.persen_keinginan}% Keinginan,{' '}
            {profile.persen_tabungan}% Tabungan
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFormError('')
              setKebutuhan(profile.persen_kebutuhan)
              setKeinginan(profile.persen_keinginan)
              setTabungan(profile.persen_tabungan)
              setRatioModal(true)
            }}
            className="min-h-[44px] px-3 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-primary-700 hover:bg-primary-50 flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            Ubah %
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('')
              setCatModal(true)
            }}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors"
            aria-label="Tambah kategori budget"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {pageError && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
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
          <section
            key={grp.key}
            className="bg-white rounded-2xl p-4 border border-cashly-border"
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-primary-900">{grp.label}</h2>
              <button
                type="button"
                aria-expanded={!isCollapsed}
                aria-label={`${isCollapsed ? 'Tampilkan' : 'Sembunyikan'} kategori ${grp.label}`}
                onClick={() => setCollapsed((p) => ({ ...p, [grp.key]: !p[grp.key] }))}
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl hover:bg-cashly-bg flex items-center justify-center text-cashly-muted"
              >
                {isCollapsed ? (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="h-2 rounded-full bg-cashly-bg overflow-hidden mb-2">
              <div
                className={`h-full rounded-full ${
                  grpPct >= 100 ? 'bg-cashly-expense' : grpPct >= 80 ? 'bg-amber-500' : 'bg-primary-500'
                }`}
                style={{ width: `${grpPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-medium text-cashly-muted pb-3 border-b border-cashly-border">
              <span>Terpakai: {formatRupiah(totalSpent, privacyMode)}</span>
              <span>Batas: {formatRupiah(totalLimit, privacyMode)}</span>
            </div>

            {!isCollapsed && (
              <div className="divide-y divide-cashly-border mt-1">
                {grpCats.map((cat) => {
                  const spent = spentByCat[cat.id] || 0
                  const limit = budgetByCat[cat.id] || 0
                  const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0
                  const isEditing = editCatId === cat.id

                  return (
                    <div key={cat.id} className="py-3 flex items-center gap-3">
                      <span className="text-lg w-8 text-center shrink-0" aria-hidden="true">
                        {cat.ikon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-primary-900 truncate">
                            {cat.nama}
                          </span>
                          <span className="font-num text-sm font-bold text-primary-900 shrink-0">
                            {formatRupiah(spent, privacyMode)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-cashly-bg overflow-hidden my-1.5">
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
                              type="number"
                              value={editLimitVal}
                              onChange={(e) => setEditLimitVal(e.target.value)}
                              className="w-32 min-h-[40px] px-2.5 rounded-lg border border-primary-400 font-num text-xs"
                              placeholder="Batas Rp"
                            />
                            <button
                              type="button"
                              onClick={() => saveCategoryBudget(cat.id)}
                              className="min-h-[40px] px-3 rounded-lg bg-primary-500 text-white text-xs font-semibold"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditCatId(null)}
                              className="min-h-[40px] px-2 text-xs text-cashly-muted"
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
                                setEditLimitVal(String(limit))
                              }}
                              className="min-h-[36px] text-primary-500 font-semibold hover:underline"
                            >
                              Ubah batas
                            </button>
                            <span className="font-num">dari {formatRupiah(limit, privacyMode)}</span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('')
                          setPendingDelete(cat)
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-xl text-cashly-muted hover:text-cashly-expense hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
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

      <Modal open={ratioModal} title="Atur Proporsi Budget" onClose={() => setRatioModal(false)}>
        <div className="space-y-4">
          {[
            { id: 'r-keb', label: 'Kebutuhan', val: kebutuhan, set: setKebutuhan },
            { id: 'r-kei', label: 'Keinginan', val: keinginan, set: setKeinginan },
            { id: 'r-tab', label: 'Tabungan', val: tabungan, set: setTabungan },
          ].map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <label htmlFor={item.id} className="text-sm font-semibold text-primary-900 w-24">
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
                className="flex-1 accent-primary-500"
              />
              <span className="font-num font-bold text-sm w-12 text-right">{item.val}%</span>
            </div>
          ))}
          <div
            className={`text-xs font-semibold p-2.5 rounded-xl text-center border ${
              totalPersen === 100
                ? 'bg-emerald-50 border-emerald-200 text-cashly-income'
                : 'bg-red-50 border-red-200 text-cashly-expense'
            }`}
          >
            Total: {totalPersen}% {totalPersen === 100 ? '(sesuai)' : '(harus tepat 100%)'}
          </div>
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {formError}
            </div>
          )}
          <button
            type="button"
            onClick={saveRatios}
            disabled={totalPersen !== 100}
            className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm transition-colors disabled:opacity-40"
          >
            Simpan Proporsi
          </button>
        </div>
      </Modal>

      <Modal open={catModal} title="Tambah Kategori Baru" onClose={() => setCatModal(false)}>
        <form onSubmit={handleAddCategory} className="space-y-3.5">
          <div className="grid grid-cols-4 gap-2">
            <div>
              <label htmlFor="cat-ikon" className="block text-xs font-semibold text-cashly-muted mb-1">
                Simbol
              </label>
              <input
                id="cat-ikon"
                type="text"
                value={newCatIkon}
                onChange={(e) => setNewCatIkon(e.target.value)}
                className="w-full min-h-[44px] px-2 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-center text-base"
              />
            </div>
            <div className="col-span-3">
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
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cat-grp" className="block text-xs font-semibold text-cashly-muted mb-1">
              Kelompok budget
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
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {formError}
            </div>
          )}
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm transition-colors"
          >
            Simpan Kategori
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus Kategori?"
        description={
          pendingDelete
            ? `Kategori "${pendingDelete.nama}" dan batas budgetnya akan dihapus. Transaksi lama tetap aman dan menjadi "Lainnya".`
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
