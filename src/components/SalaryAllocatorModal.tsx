import React, { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import {
  formatRupiah,
  formatRupiahInput,
  getPeriodProgress,
  parseRupiahInput,
} from '../lib/format'
import { buildCategoryBudgetAllocation, SALARY_PRESETS } from '../lib/salaryAllocator'
import { Modal } from './Modal'

interface SalaryAllocatorModalProps {
  open: boolean
  initialSalary?: number
  onClose: () => void
  onApplied?: (summary: string) => void
}

export const SalaryAllocatorModal: React.FC<SalaryAllocatorModalProps> = ({
  open,
  initialSalary = 0,
  onClose,
  onApplied,
}) => {
  const { profile, categories, applyBudgetPlan } = useCashly()
  const [gajiText, setGajiText] = useState('')
  const [kebutuhan, setKebutuhan] = useState(profile.persen_kebutuhan)
  const [keinginan, setKeinginan] = useState(profile.persen_keinginan)
  const [tabungan, setTabungan] = useState(profile.persen_tabungan)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!open) return
    setGajiText(initialSalary > 0 ? formatRupiahInput(initialSalary) : '')
    setKebutuhan(profile.persen_kebutuhan || 50)
    setKeinginan(profile.persen_keinginan || 30)
    setTabungan(profile.persen_tabungan || 20)
    setShowBreakdown(false)
    setErrorMsg('')
  }, [open, initialSalary, profile.persen_kebutuhan, profile.persen_keinginan, profile.persen_tabungan])

  const gajiNum = parseRupiahInput(gajiText)
  const totalPersen = kebutuhan + keinginan + tabungan
  const period = getPeriodProgress(profile.awal_periode)

  const plan = useMemo(
    () => buildCategoryBudgetAllocation(gajiNum, kebutuhan, keinginan, tabungan, categories),
    [gajiNum, kebutuhan, keinginan, tabungan, categories]
  )

  const poolKeb = Math.round((gajiNum * kebutuhan) / 100)
  const poolKei = Math.round((gajiNum * keinginan) / 100)
  const poolTab = Math.round((gajiNum * tabungan) / 100)
  const dailySafe = Math.round((poolKeb + poolKei) / Math.max(1, period.totalDays))

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    if (gajiNum <= 0) {
      setErrorMsg('Masukkan nominal gaji lebih dari Rp0.')
      return
    }
    if (totalPersen !== 100) {
      setErrorMsg(`Total persentase saat ini ${totalPersen}%. Harus tepat 100%.`)
      return
    }
    setSaving(true)
    try {
      await applyBudgetPlan(plan)
      onApplied?.(
        `Anggaran bulan ini diatur dari gaji ${formatRupiah(gajiNum)} (${kebutuhan}/${keinginan}/${tabungan}).`
      )
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menerapkan pembagian gaji.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} title="Bagi Gaji Otomatis" onClose={onClose}>
      <form onSubmit={handleApply} className="space-y-4">
        <div>
          <label htmlFor="alloc-gaji" className="block text-xs font-semibold text-cashly-muted mb-1">
            Nominal Gaji / Pemasukan Bulan Ini
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-num text-sm font-semibold text-cashly-muted">
              Rp
            </span>
            <input
              id="alloc-gaji"
              type="text"
              inputMode="numeric"
              required
              placeholder="5.000.000"
              value={gajiText}
              onChange={(e) => setGajiText(formatRupiahInput(e.target.value))}
              className="w-full h-[46px] pl-10 pr-3.5 rounded-xl border border-cashly-border bg-cashly-bg font-num text-base font-bold text-cashly-ink focus:border-primary-700 focus:bg-white"
            />
          </div>
        </div>

        {/* Preset Ideal Pills */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-cashly-muted">
            Pilih Pola Ideal (atau ubah manual)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SALARY_PRESETS.map((p) => {
              const active =
                kebutuhan === p.kebutuhan && keinginan === p.keinginan && tabungan === p.tabungan
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setKebutuhan(p.kebutuhan)
                    setKeinginan(p.keinginan)
                    setTabungan(p.tabungan)
                  }}
                  className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-primary-50 border-primary-700 text-cashly-ink'
                      : 'bg-cashly-bg border-[#E2E8F0] text-cashly-ink hover:border-primary-300'
                  }`}
                >
                  <div className="font-num text-xs font-bold">{p.label}</div>
                  <div className="text-[11px] text-cashly-muted">{p.subtitle}</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Custom % + Live Breakdown */}
        <div className="rounded-2xl bg-cashly-bg border border-[#E6EEF0] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-cashly-ink">Kebutuhan Pokok</div>
              <div className="font-num text-xs font-bold text-primary-700">
                {formatRupiah(poolKeb)}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                aria-label="Persen kebutuhan"
                type="number"
                min={0}
                max={100}
                value={kebutuhan}
                onChange={(e) => setKebutuhan(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="w-16 h-9 px-2 rounded-lg border border-cashly-border bg-white font-num text-xs font-bold text-center text-cashly-ink"
              />
              <span className="text-xs font-semibold text-cashly-muted">%</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-cashly-ink">Keinginan &amp; Jajan</div>
              <div className="font-num text-xs font-bold text-[#047857]">
                {formatRupiah(poolKei)}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                aria-label="Persen keinginan"
                type="number"
                min={0}
                max={100}
                value={keinginan}
                onChange={(e) => setKeinginan(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="w-16 h-9 px-2 rounded-lg border border-cashly-border bg-white font-num text-xs font-bold text-center text-cashly-ink"
              />
              <span className="text-xs font-semibold text-cashly-muted">%</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-cashly-ink">Tabungan &amp; Dana Darurat</div>
              <div className="font-num text-xs font-bold text-cashly-income">
                {formatRupiah(poolTab)}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                aria-label="Persen tabungan"
                type="number"
                min={0}
                max={100}
                value={tabungan}
                onChange={(e) => setTabungan(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="w-16 h-9 px-2 rounded-lg border border-cashly-border bg-white font-num text-xs font-bold text-center text-cashly-ink"
              />
              <span className="text-xs font-semibold text-cashly-muted">%</span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
            {totalPersen !== 100 ? (
              <span className="text-cashly-expense font-semibold">
                Total persentase {totalPersen}% (harus 100%)
              </span>
            ) : (
              <>
                <span className="text-cashly-muted">Estimasi jatah belanja harian</span>
                <span className="font-num font-bold text-primary-900">
                  {formatRupiah(dailySafe)}/hari
                </span>
              </>
            )}
          </div>
        </div>

        {/* Collapsible Per-Category Breakdown Preview */}
        {plan.items.length > 0 && totalPersen === 100 && gajiNum > 0 && (
          <div className="rounded-xl border border-[#EDF2F5] bg-white">
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="w-full min-h-[42px] px-3.5 flex items-center justify-between text-xs font-semibold text-cashly-ink"
            >
              <span>Rincian batas {plan.items.length} kategori bulan ini</span>
              {showBreakdown ? (
                <ChevronUp className="w-4 h-4 text-cashly-muted" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-cashly-muted" aria-hidden="true" />
              )}
            </button>
            {showBreakdown && (
              <div className="px-3.5 pb-3 pt-1 border-t border-[#EDF2F5] max-h-44 overflow-y-auto divide-y divide-[#F1F5F9]">
                {plan.items.map((it) => (
                  <div
                    key={it.category_id}
                    className="py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-cashly-ink truncate">{it.kategori_nama}</span>
                    <span className="font-num font-semibold text-primary-700 shrink-0">
                      {formatRupiah(it.batas)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
          >
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={saving || totalPersen !== 100 || gajiNum <= 0}
          className="w-full min-h-[48px] rounded-[14px] emerald-cta text-white font-heading font-semibold text-sm transition-all disabled:opacity-45"
        >
          {saving ? 'Menerapkan...' : 'Terapkan ke Anggaran Bulan Ini'}
        </button>
      </form>
    </Modal>
  )
}
