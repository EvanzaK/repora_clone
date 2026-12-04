import React, { useEffect, useState } from 'react'
import {
  Database,
  Download,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Type,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { TextSizeOption } from '../types'

export const ProfilePage: React.FC = () => {
  const {
    mode,
    profile,
    wallets,
    privacyMode,
    togglePrivacyMode,
    updateProfile,
    setTextSize,
    exportTransactionsCSV,
    resetLocalData,
    clearToEmptyLocal,
    signOut,
  } = useCashly()

  const [nama, setNama] = useState(profile.nama)
  const [awalPeriode, setAwalPeriode] = useState(profile.awal_periode)
  const [savedToast, setSavedToast] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [textSizeError, setTextSizeError] = useState('')

  useEffect(() => {
    setNama(profile.nama)
    setAwalPeriode(profile.awal_periode)
  }, [profile.nama, profile.awal_periode])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')
    try {
      await updateProfile({
        nama: nama.trim() || profile.nama,
        awal_periode: Math.min(28, Math.max(1, awalPeriode)),
      })
      setSavedToast(true)
      setTimeout(() => setSavedToast(false), 2500)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.')
    }
  }

  const initials = (profile.nama || 'P').slice(0, 2).toUpperCase()

  return (
    <div className="space-y-5 pb-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-900">Profil & Pengaturan</h1>
        <p className="text-xs text-cashly-muted mt-0.5">Kelola akun, preferensi, dan privasimu.</p>
      </div>

      {/* Grounded Account Summary */}
      <section className="bg-primary-900 rounded-2xl p-5 text-white flex items-center gap-3.5">
        <div
          className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center font-bold text-base shrink-0"
          aria-hidden="true"
        >
          {initials}
        </div>
        <div className="min-w-0">
          <div className="font-bold text-lg truncate">{profile.nama}</div>
          <div className="text-xs text-primary-100 truncate">{profile.email}</div>
          <div className="inline-flex items-center gap-1.5 mt-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/15">
            <Database className="w-3 h-3" aria-hidden="true" />
            <span>
              {mode === 'supabase' ? 'Terhubung ke Supabase Cloud' : 'Mode Lokal (Browser Preview)'}
            </span>
          </div>
        </div>
      </section>

      {/* Preferensi Dasar */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-2xl p-5 border border-cashly-border space-y-3.5"
      >
        <h2 className="text-sm font-bold text-primary-900">Preferensi Dasar</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="p-nama" className="block text-xs font-semibold text-cashly-muted mb-1">
              Nama panggilan
            </label>
            <input
              id="p-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="p-periode" className="block text-xs font-semibold text-cashly-muted mb-1">
              Awal periode (1-28)
            </label>
            <input
              id="p-periode"
              type="number"
              min={1}
              max={28}
              value={awalPeriode}
              onChange={(e) => setAwalPeriode(Number(e.target.value) || 1)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg font-num text-sm focus:border-primary-500 focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="p-wallet" className="block text-xs font-semibold text-cashly-muted mb-1">
            Dompet default Chat AI
          </label>
          <select
            id="p-wallet"
            value={profile.dompet_default_id || ''}
            disabled={wallets.length === 0}
            onChange={async (e) => {
              setSaveError('')
              try {
                await updateProfile({ dompet_default_id: e.target.value || null })
              } catch (err) {
                setSaveError(err instanceof Error ? err.message : 'Gagal mengubah dompet default.')
              }
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-cashly-border bg-cashly-bg text-sm disabled:opacity-60"
          >
            {wallets.length === 0 ? (
              <option value="">Belum ada dompet</option>
            ) : (
              <>
                <option value="">Otomatis (dompet pertama)</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nama}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        {saveError && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
            {saveError}
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-xs transition-colors"
        >
          {savedToast ? 'Pengaturan Tersimpan' : 'Simpan Pengaturan'}
        </button>
      </form>

      {/* Ukuran Teks */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border space-y-3">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4 text-primary-700" aria-hidden="true" />
          <h2 className="text-sm font-bold text-primary-900">Ukuran Teks</h2>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(['kecil', 'normal', 'besar'] as TextSizeOption[]).map((sz) => (
            <button
              key={sz}
              type="button"
              aria-pressed={profile.ukuran_teks === sz}
              onClick={async () => {
                setTextSizeError('')
                try {
                  await setTextSize(sz)
                } catch (err) {
                  setTextSizeError(
                    err instanceof Error ? err.message : 'Gagal menyimpan ukuran teks.'
                  )
                }
              }}
              className={`min-h-[44px] rounded-xl text-xs font-semibold capitalize border transition-colors ${
                profile.ukuran_teks === sz
                  ? 'bg-primary-900 border-primary-900 text-white'
                  : 'bg-cashly-bg border-cashly-border text-primary-900 hover:bg-primary-50'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
        {textSizeError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
          >
            {textSizeError}
          </div>
        )}
      </section>

      {/* Keamanan & Data */}
      <section className="bg-white rounded-2xl p-5 border border-cashly-border space-y-2.5">
        <h2 className="text-sm font-bold text-primary-900 mb-1">Keamanan & Data</h2>

        <button
          type="button"
          onClick={togglePrivacyMode}
          aria-pressed={privacyMode}
          className="w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-xl bg-cashly-bg border border-cashly-border hover:bg-primary-50 text-xs font-semibold text-primary-900 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary-700" aria-hidden="true" />
            Mode Privasi (Sembunyikan Nominal)
          </span>
          <span className={privacyMode ? 'text-primary-700 font-bold' : 'text-cashly-muted'}>
            {privacyMode ? 'Aktif' : 'Nonaktif'}
          </span>
        </button>

        <button
          type="button"
          onClick={exportTransactionsCSV}
          className="w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-xl bg-cashly-bg border border-cashly-border hover:bg-primary-50 text-xs font-semibold text-primary-900 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Download className="w-4 h-4 text-primary-700" aria-hidden="true" />
            Ekspor Transaksi (CSV / Google Sheets)
          </span>
          <span className="text-primary-500">Unduh</span>
        </button>

        <div className="p-3 rounded-xl bg-primary-50 border border-primary-200 text-xs text-primary-900 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-cashly-income shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Data keuanganmu terenkripsi saat dikirim (HTTPS) dan terisolasi penuh untuk akunmu
            sendiri.
          </span>
        </div>

        {mode === 'local' && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={clearToEmptyLocal}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl bg-cashly-bg border border-cashly-border hover:bg-primary-50 text-primary-900 text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Mulai Kosong
            </button>
            <button
              type="button"
              onClick={resetLocalData}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl bg-amber-100 text-cashly-warning text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Muat Contoh
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={signOut}
          className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-cashly-expense text-xs font-bold transition-colors"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Keluar Akun
        </button>
      </section>
    </div>
  )
}
