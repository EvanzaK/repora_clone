import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  Calendar,
  ChevronRight,
  Download,
  KeyRound,
  Lock,
  LogOut,
  RotateCcw,
  Trash2,
  Type,
  Wallet as WalletIcon,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { Modal } from '../components/Modal'
import { ReportRangeOption, TextSizeOption } from '../types'

type ActiveSheet = null | 'name' | 'period' | 'wallet' | 'password' | 'logout'

const REPORT_RANGE_OPTIONS: Array<{ value: ReportRangeOption; label: string }> = [
  { value: 'mingguan', label: 'Minggu' },
  { value: 'bulanan', label: 'Bulan' },
  { value: 'tahunan', label: 'Tahun' },
]

const TEXT_SIZE_OPTIONS: Array<{ value: TextSizeOption; label: string }> = [
  { value: 'kecil', label: 'Kecil' },
  { value: 'normal', label: 'Normal' },
  { value: 'besar', label: 'Besar' },
]

export const ProfilePage: React.FC = () => {
  const {
    mode,
    profile,
    wallets,
    privacyMode,
    togglePrivacyMode,
    reportRange,
    setReportRange,
    updateProfile,
    setTextSize,
    updatePassword,
    exportTransactionsCSV,
    resetLocalData,
    clearToEmptyLocal,
    signOut,
  } = useCashly()

  const [sheet, setSheet] = useState<ActiveSheet>(null)
  const [namaInput, setNamaInput] = useState(profile.nama)
  const [periodeInput, setPeriodeInput] = useState(profile.awal_periode)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [sheetError, setSheetError] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    setNamaInput(profile.nama)
    setPeriodeInput(profile.awal_periode)
  }, [profile.nama, profile.awal_periode])

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text })
    window.clearTimeout((window as unknown as { __cashlyProfileTimer?: number }).__cashlyProfileTimer)
    ;(window as unknown as { __cashlyProfileTimer?: number }).__cashlyProfileTimer = window.setTimeout(
      () => setFeedback(null),
      2600
    )
  }

  const openSheet = (target: ActiveSheet) => {
    setSheetError('')
    if (target === 'name') setNamaInput(profile.nama)
    if (target === 'period') setPeriodeInput(profile.awal_periode)
    if (target === 'password') {
      setNewPassword('')
      setConfirmPassword('')
    }
    setSheet(target)
  }

  const closeSheet = () => {
    if (saving) return
    setSheet(null)
    setSheetError('')
  }

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = namaInput.trim()
    if (!clean) {
      setSheetError('Nama panggilan tidak boleh kosong.')
      return
    }
    setSaving(true)
    setSheetError('')
    try {
      await updateProfile({ nama: clean })
      setSheet(null)
      showFeedback('ok', 'Nama panggilan diperbarui.')
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : 'Gagal memperbarui nama.')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault()
    const clamped = Math.min(28, Math.max(1, Math.round(Number(periodeInput) || 1)))
    setSaving(true)
    setSheetError('')
    try {
      await updateProfile({ awal_periode: clamped })
      setSheet(null)
      showFeedback('ok', `Awal periode diatur ke tanggal ${clamped}.`)
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : 'Gagal memperbarui awal periode.')
    } finally {
      setSaving(false)
    }
  }

  const handleSelectWallet = async (walletId: string | null, label: string) => {
    setSaving(true)
    setSheetError('')
    try {
      await updateProfile({ dompet_default_id: walletId })
      setSheet(null)
      showFeedback('ok', `Dompet default AI: ${label}.`)
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : 'Gagal mengubah dompet default.')
    } finally {
      setSaving(false)
    }
  }

  const handleSelectTextSize = async (sz: TextSizeOption) => {
    try {
      await setTextSize(sz)
      showFeedback('ok', `Ukuran teks: ${sz}.`)
    } catch (err) {
      showFeedback('err', err instanceof Error ? err.message : 'Gagal menyimpan ukuran teks.')
    }
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSheetError('')
    if (newPassword.length < 6) {
      setSheetError('Password baru minimal 6 karakter.')
      return
    }
    if (newPassword !== confirmPassword) {
      setSheetError('Konfirmasi password tidak cocok.')
      return
    }
    setSaving(true)
    try {
      const res = await updatePassword(newPassword)
      if (res.error) {
        setSheetError(res.error)
      } else {
        setSheet(null)
        showFeedback('ok', 'Password berhasil diperbarui.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleExportCSV = () => {
    exportTransactionsCSV()
    showFeedback('ok', 'File CSV transaksi diunduh.')
  }

  const handleConfirmLogout = async () => {
    setSaving(true)
    try {
      await signOut()
      setSheet(null)
    } finally {
      setSaving(false)
    }
  }

  const initials = (profile.nama || 'P').slice(0, 2).toUpperCase()
  const defaultWalletName =
    wallets.find((w) => w.id === profile.dompet_default_id)?.nama || 'Otomatis'

  return (
    <div className="space-y-4 pb-6">
      <h1 className="text-2xl font-bold text-primary-900">Profil &amp; Pengaturan</h1>

      {/* Identity Motif: Grounded Navy Account Anchor */}
      <section className="navy-ledger rounded-2xl px-4 py-3.5 text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-xl bg-white/15 border border-white/10 flex items-center justify-center font-bold text-sm tracking-wide shrink-0"
            aria-hidden="true"
          >
            {initials}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base leading-tight truncate">{profile.nama}</div>
            <div className="text-xs text-primary-100/90 mt-0.5 truncate">{profile.email}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openSheet('name')}
          className="shrink-0 min-h-[36px] px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 text-xs font-semibold text-white transition-colors"
        >
          Ubah
        </button>
      </section>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold ${
            feedback.type === 'err'
              ? 'bg-red-50 border-red-200 text-cashly-expense'
              : 'bg-emerald-50 border-emerald-200 text-cashly-income'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Group 1: Pengaturan */}
      <section className="space-y-1.5">
        <h2 className="px-1 text-xs font-semibold text-cashly-muted">Pengaturan</h2>
        <div className="bg-white rounded-2xl border border-cashly-border divide-y divide-[#EDF2F8] overflow-hidden">
          {/* Awal Periode */}
          <button
            type="button"
            onClick={() => openSheet('period')}
            className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFD] active:bg-primary-50 text-left transition-colors"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Calendar className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-primary-900 truncate">Awal Periode</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              <span className="font-num text-xs font-bold text-primary-500">
                Tgl {profile.awal_periode}
              </span>
              <ChevronRight className="w-4 h-4 text-[#8FA0B5]" aria-hidden="true" />
            </span>
          </button>

          {/* Dompet Default AI */}
          <button
            type="button"
            onClick={() => openSheet('wallet')}
            className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFD] active:bg-primary-50 text-left transition-colors"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <WalletIcon className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-primary-900 truncate">
                Dompet Default AI
              </span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0 max-w-[42%]">
              <span className="text-xs font-semibold text-cashly-muted truncate">
                {defaultWalletName}
              </span>
              <ChevronRight className="w-4 h-4 text-[#8FA0B5] shrink-0" aria-hidden="true" />
            </span>
          </button>

          {/* Rentang Laporan */}
          <div className="min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <BarChart3 className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-primary-900 truncate">
                Rentang Laporan
              </span>
            </span>
            <div
              className="inline-flex p-0.5 rounded-xl bg-cashly-bg border border-cashly-border shrink-0"
              role="group"
              aria-label="Rentang laporan"
            >
              {REPORT_RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={reportRange === opt.value}
                  onClick={() => {
                    setReportRange(opt.value)
                    showFeedback('ok', `Rentang laporan: ${opt.label}.`)
                  }}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                    reportRange === opt.value
                      ? 'bg-primary-500 text-white'
                      : 'text-cashly-muted hover:text-primary-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ukuran Teks */}
          <div className="min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Type className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-primary-900 truncate">Ukuran Teks</span>
            </span>
            <div
              className="inline-flex p-0.5 rounded-xl bg-cashly-bg border border-cashly-border shrink-0"
              role="group"
              aria-label="Ukuran teks"
            >
              {TEXT_SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={profile.ukuran_teks === opt.value}
                  onClick={() => handleSelectTextSize(opt.value)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                    profile.ukuran_teks === opt.value
                      ? 'bg-primary-500 text-white'
                      : 'text-cashly-muted hover:text-primary-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode Privasi */}
          <div className="min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Lock className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-primary-900 truncate">Mode Privasi</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={privacyMode}
              aria-label="Mode Privasi"
              onClick={togglePrivacyMode}
              className={`w-12 h-7 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
                privacyMode ? 'bg-primary-500' : 'bg-[#CBD5E1]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  privacyMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Group 2: Data & Akun */}
      <section className="space-y-1.5">
        <h2 className="px-1 text-xs font-semibold text-cashly-muted">Data &amp; Akun</h2>
        <div className="bg-white rounded-2xl border border-cashly-border divide-y divide-[#EDF2F8] overflow-hidden">
          {/* Ekspor Data (CSV) */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFD] active:bg-primary-50 text-left transition-colors"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Download className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-primary-900 truncate">
                Ekspor Data (CSV)
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#8FA0B5] shrink-0" aria-hidden="true" />
          </button>

          {/* Ubah Password (Supabase mode) */}
          {mode === 'supabase' && (
            <button
              type="button"
              onClick={() => openSheet('password')}
              className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFD] active:bg-primary-50 text-left transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <KeyRound className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold text-primary-900 truncate">
                  Ubah Password
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#8FA0B5] shrink-0" aria-hidden="true" />
            </button>
          )}

          {/* Local preview utilities (shown only when Supabase is not configured) */}
          {mode === 'local' && (
            <>
              <button
                type="button"
                onClick={() => {
                  clearToEmptyLocal()
                  showFeedback('ok', 'Data lokal dikosongkan.')
                }}
                className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFD] active:bg-primary-50 text-left transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-8 h-8 rounded-[9px] bg-primary-50 text-primary-500 flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Trash2 className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold text-primary-900 truncate">
                    Mulai Kosong
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8FA0B5] shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  resetLocalData()
                  showFeedback('ok', 'Data contoh dimuat ulang.')
                }}
                className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFD] active:bg-primary-50 text-left transition-colors"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-8 h-8 rounded-[9px] bg-amber-50 text-cashly-warning flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold text-primary-900 truncate">
                    Muat Data Contoh
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8FA0B5] shrink-0" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Keluar Akun */}
          <button
            type="button"
            onClick={() => openSheet('logout')}
            className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-rose-50/60 active:bg-rose-50 text-left transition-colors"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className="w-8 h-8 rounded-[9px] bg-rose-50 text-cashly-expense flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <LogOut className="w-4 h-4" />
              </span>
              <span className="text-sm font-semibold text-cashly-expense truncate">
                Keluar Akun
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-cashly-expense/60 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Modal: Ubah Nama */}
      <Modal open={sheet === 'name'} title="Ubah Nama" onClose={closeSheet}>
        <form onSubmit={handleSaveName} className="space-y-3.5">
          <div>
            <label htmlFor="sheet-nama" className="block text-xs font-semibold text-cashly-muted mb-1.5">
              Nama panggilan
            </label>
            <input
              id="sheet-nama"
              type="text"
              value={namaInput}
              onChange={(e) => setNamaInput(e.target.value)}
              placeholder="Nama panggilanmu"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm text-primary-900 focus:border-primary-500 focus:bg-white"
            />
          </div>
          {sheetError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {sheetError}
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </form>
      </Modal>

      {/* Modal: Awal Periode */}
      <Modal open={sheet === 'period'} title="Awal Periode (1-28)" onClose={closeSheet}>
        <form onSubmit={handleSavePeriod} className="space-y-3.5">
          <div>
            <label htmlFor="sheet-periode" className="block text-xs font-semibold text-cashly-muted mb-1.5">
              Tanggal mulai periode
            </label>
            <input
              id="sheet-periode"
              type="number"
              min={1}
              max={28}
              value={periodeInput}
              onChange={(e) => setPeriodeInput(Number(e.target.value) || 1)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num text-sm font-bold text-primary-900 focus:border-primary-500 focus:bg-white"
            />
          </div>
          {sheetError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {sheetError}
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </form>
      </Modal>

      {/* Modal: Dompet Default AI */}
      <Modal open={sheet === 'wallet'} title="Dompet Default AI" onClose={closeSheet}>
        <div className="space-y-2">
          {wallets.length === 0 ? (
            <p className="text-xs text-cashly-muted py-3 text-center">
              Belum ada dompet. Tambahkan dompet terlebih dahulu di menu Dompet.
            </p>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSelectWallet(null, 'Otomatis')}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition-colors ${
                  !profile.dompet_default_id
                    ? 'bg-primary-50 border-primary-500 text-primary-500'
                    : 'bg-cashly-bg border-cashly-border text-primary-900 hover:bg-primary-50/50'
                }`}
              >
                <span>Otomatis</span>
                {!profile.dompet_default_id && <span>Dipilih</span>}
              </button>
              {wallets.map((w) => {
                const active = profile.dompet_default_id === w.id
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={saving}
                    onClick={() => handleSelectWallet(w.id, w.nama)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-primary-50 border-primary-500 text-primary-500'
                        : 'bg-cashly-bg border-cashly-border text-primary-900 hover:bg-primary-50/50'
                    }`}
                  >
                    <span className="truncate">{w.nama}</span>
                    {active && <span className="shrink-0">Dipilih</span>}
                  </button>
                )
              })}
            </>
          )}
          {sheetError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {sheetError}
            </div>
          )}
        </div>
      </Modal>

      {/* Modal: Ubah Password */}
      <Modal open={sheet === 'password'} title="Ubah Password" onClose={closeSheet}>
        <form onSubmit={handleSavePassword} className="space-y-3.5">
          <div>
            <label htmlFor="sheet-new-pass" className="block text-xs font-semibold text-cashly-muted mb-1.5">
              Password baru
            </label>
            <input
              id="sheet-new-pass"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm text-primary-900 focus:border-primary-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="sheet-confirm-pass" className="block text-xs font-semibold text-cashly-muted mb-1.5">
              Ulangi password baru
            </label>
            <input
              id="sheet-confirm-pass"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ketik ulang password baru"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm text-primary-900 focus:border-primary-500 focus:bg-white"
            />
          </div>
          {sheetError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
              {sheetError}
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Password'}
          </button>
        </form>
      </Modal>

      {/* Modal: Konfirmasi Keluar Akun */}
      <Modal open={sheet === 'logout'} title="Keluar dari Akun?" onClose={closeSheet}>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={closeSheet}
            className="min-h-[44px] rounded-xl bg-cashly-bg border border-cashly-border text-xs font-semibold text-primary-900 hover:bg-primary-50 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirmLogout}
            className="min-h-[44px] rounded-xl bg-cashly-expense hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {saving ? 'Keluar...' : 'Keluar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
