import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, Camera, Image as ImageIcon, Loader2, Receipt } from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { evaluateAntiBoncosWarnings } from '../lib/antiBoncos'
import { formatRupiah, formatRupiahInput, getTodayISO, parseRupiahInput } from '../lib/format'
import { compressImageToDataUrl, matchWalletFromReceipt, ReceiptBreakdown } from '../lib/receiptOcr'
import { AntiBoncosBanner } from './AntiBoncosBanner'
import { Modal } from './Modal'

interface ReceiptScanModalProps {
  open: boolean
  onClose: () => void
}

export const ReceiptScanModal: React.FC<ReceiptScanModalProps> = ({ open, onClose }) => {
  const {
    wallets,
    walletBalances,
    categories,
    budgets,
    transactions,
    profile,
    antiBoncosEnabled,
    scanReceiptPhoto,
    addTransaction,
  } = useCashly()

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const submittingRef = useRef(false)

  const [previewUrl, setPreviewUrl] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanNotice, setScanNotice] = useState('')
  const [breakdown, setBreakdown] = useState<ReceiptBreakdown | null>(null)
  const [metodeBayar, setMetodeBayar] = useState('')
  const [judul, setJudul] = useState('')
  const [nominalText, setNominalText] = useState('')
  const [tanggal, setTanggal] = useState(getTodayISO())
  const [walletId, setWalletId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [catatan, setCatatan] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.tipe === 'keluar'),
    [categories]
  )

  useEffect(() => {
    if (!open) return
    setPreviewUrl('')
    setScanning(false)
    setScanNotice('')
    setBreakdown(null)
    setMetodeBayar('')
    setJudul('')
    setNominalText('')
    setTanggal(getTodayISO())
    const validDefault =
      profile.dompet_default_id && wallets.some((w) => w.id === profile.dompet_default_id)
        ? profile.dompet_default_id
        : wallets[0]?.id || ''
    setWalletId(validDefault)
    const fallbackCat =
      expenseCategories.find((c) => /belanja|bahan|lain/i.test(c.nama)) || expenseCategories[0]
    setCategoryId(fallbackCat?.id || '')
    setCatatan('')
    setErrorMsg('')
  }, [open, profile.dompet_default_id, wallets, expenseCategories])

  const handleFile = async (file?: File) => {
    if (!file) return
    setErrorMsg('')
    setScanNotice('')
    setBreakdown(null)
    setMetodeBayar('')
    setScanning(true)
    try {
      const dataUrl = await compressImageToDataUrl(file)
      setPreviewUrl(dataUrl)
      const parsed = await scanReceiptPhoto(dataUrl)
      setJudul(parsed.judul || 'Belanja Struk')
      setNominalText(parsed.nominal > 0 ? formatRupiahInput(parsed.nominal) : '')
      setTanggal(parsed.tanggal || getTodayISO())
      setCatatan(parsed.catatan || '')
      setBreakdown(parsed.breakdown || null)
      setMetodeBayar(parsed.metode_bayar || '')

      const matchedWalletId = matchWalletFromReceipt(parsed, wallets, walletId)
      if (matchedWalletId) setWalletId(matchedWalletId)

      const matchedCat =
        expenseCategories.find(
          (c) => c.nama.toLowerCase() === (parsed.kategori_nama || '').toLowerCase()
        ) ||
        expenseCategories.find((c) => /lain/i.test(c.nama)) ||
        expenseCategories[0]
      if (matchedCat) setCategoryId(matchedCat.id)

      if (parsed.provider === 'manual_fallback') {
        setScanNotice(
          parsed.errorDetail
            ? `Belum bisa membaca struk otomatis (${parsed.errorDetail}). Lengkapi nominal secara manual di bawah.`
            : 'Foto struk sudah dimuat. Periksa dan lengkapi nominal serta keterangannya sebelum disimpan.'
        )
      } else if (parsed.nominal <= 0) {
        setScanNotice(
          'Foto struk terbaca, tetapi angka total belum jelas. Mohon cek dan isi nominalnya di bawah.'
        )
      } else {
        setScanNotice(
          parsed.item_count && parsed.item_count > 0
            ? `Terbaca ${parsed.item_count} item dari struk. Cek kembali sebelum disimpan.`
            : 'Detail struk sudah dibaca otomatis. Cek kembali sebelum disimpan.'
        )
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal membaca struk. Kamu tetap bisa mengisi nominalnya di bawah.'
      )
    } finally {
      setScanning(false)
    }
  }

  const nominalNum = parseRupiahInput(nominalText)
  const warnings = useMemo(
    () =>
      evaluateAntiBoncosWarnings({
        enabled: antiBoncosEnabled,
        tipe: 'keluar',
        nominal: nominalNum,
        walletId,
        categoryId,
        wallets,
        walletBalances,
        categories,
        budgets,
        transactions,
        profile,
      }),
    [
      antiBoncosEnabled,
      nominalNum,
      walletId,
      categoryId,
      wallets,
      walletBalances,
      categories,
      budgets,
      transactions,
      profile,
    ]
  )

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return
    setErrorMsg('')
    if (nominalNum <= 0) {
      setErrorMsg('Masukkan total nominal struk lebih dari Rp0.')
      return
    }
    if (!walletId || !wallets.some((w) => w.id === walletId)) {
      setErrorMsg('Pilih dompet terlebih dahulu.')
      return
    }
    submittingRef.current = true
    setSaving(true)
    try {
      await addTransaction({
        tanggal,
        tipe: 'keluar',
        nominal: nominalNum,
        wallet_id: walletId,
        wallet_tujuan_id: null,
        category_id: categoryId || null,
        judul: judul.trim() || 'Belanja Struk',
        catatan: catatan.trim(),
        sumber: 'ai',
      })
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan transaksi struk.')
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  return (
    <Modal open={open} title="Foto Struk Belanja" onClose={onClose}>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      {!previewUrl ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-cashly-bg border border-[#E2E8F0] p-5 text-center space-y-2.5">
            <span className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-700 inline-flex items-center justify-center">
              <Receipt className="w-6 h-6" aria-hidden="true" />
            </span>
            <p className="font-heading text-sm font-semibold text-cashly-ink">
              Foto struk belanja atau bukti transfer
            </p>
            <p className="text-xs text-cashly-muted leading-relaxed">
              Rupera membaca nama toko, tanggal, dan total nominal secara otomatis lalu menampilkannya untuk kamu cek sebelum disimpan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[48px] px-4 rounded-[14px] emerald-cta text-white font-heading font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Ambil Foto Struk</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[48px] px-4 rounded-[14px] bg-cashly-bg hover:bg-primary-50 border border-cashly-border text-cashly-ink font-heading font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <ImageIcon className="w-4 h-4 text-primary-700" aria-hidden="true" />
              <span>Pilih dari Galeri</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-3.5" noValidate>
          <div className="rounded-2xl bg-cashly-bg border border-[#E2E8F0] p-3 flex items-center gap-3">
            <img
              src={previewUrl}
              alt="Pratinjau foto struk"
              className="w-14 h-16 rounded-xl object-cover border border-[#CBD5E1] shrink-0 bg-white"
            />
            <div className="min-w-0 flex-1">
              {scanning ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-primary-700">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Membaca rincian struk...</span>
                </div>
              ) : (
                <>
                  <div className="text-xs font-bold text-cashly-ink truncate">
                    {judul || 'Struk Belanja'}
                  </div>
                  <div className="text-[11px] text-cashly-muted mt-0.5 leading-snug">
                    {scanNotice || 'Periksa nominal dan kategori sebelum disimpan.'}
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              disabled={scanning}
              onClick={() => galleryInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-primary-700 hover:bg-primary-100 shrink-0"
            >
              Ganti
            </button>
          </div>

          {!scanning &&
            (metodeBayar ||
              (breakdown &&
                ((breakdown.subtotal || 0) > 0 ||
                  (breakdown.diskon || 0) > 0 ||
                  (breakdown.tunai || 0) > 0 ||
                  (breakdown.kembalian || 0) > 0))) && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-cashly-muted">
                {metodeBayar && (
                  <span>
                    Metode: <strong className="text-cashly-ink">{metodeBayar}</strong>
                  </span>
                )}
                {(breakdown?.total_item || 0) > 0 && (
                  <span>
                    Item: <strong className="font-num text-cashly-ink">{breakdown?.total_item}</strong>
                  </span>
                )}
                {(breakdown?.subtotal || 0) > 0 && (
                  <span>
                    Subtotal:{' '}
                    <strong className="font-num text-cashly-ink">
                      {formatRupiah(breakdown?.subtotal || 0)}
                    </strong>
                  </span>
                )}
                {(breakdown?.diskon || 0) > 0 && (
                  <span>
                    Diskon:{' '}
                    <strong className="font-num text-cashly-income">
                      -{formatRupiah(breakdown?.diskon || 0)}
                    </strong>
                  </span>
                )}
                {(breakdown?.pajak || 0) > 0 && (
                  <span>
                    Pajak/Biaya:{' '}
                    <strong className="font-num text-cashly-ink">
                      +{formatRupiah(breakdown?.pajak || 0)}
                    </strong>
                  </span>
                )}
                {(breakdown?.tunai || 0) > 0 && (
                  <span>
                    Bayar:{' '}
                    <strong className="font-num text-cashly-ink">
                      {formatRupiah(breakdown?.tunai || 0)}
                    </strong>
                  </span>
                )}
                {(breakdown?.kembalian || 0) > 0 && (
                  <span>
                    Kembali:{' '}
                    <strong className="font-num text-cashly-ink">
                      {formatRupiah(breakdown?.kembalian || 0)}
                    </strong>
                  </span>
                )}
              </div>
            )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="rcpt-judul" className="block text-xs font-semibold text-cashly-muted mb-1">
                Nama toko / keterangan
              </label>
              <input
                id="rcpt-judul"
                type="text"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Contoh: Belanja Indomaret"
                className="w-full h-[44px] px-3 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-700 focus:bg-white"
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="rcpt-nominal" className="block text-xs font-semibold text-cashly-muted mb-1">
                Total Nominal (Rp)
              </label>
              <input
                id="rcpt-nominal"
                type="text"
                inputMode="numeric"
                value={nominalText}
                onChange={(e) => setNominalText(formatRupiahInput(e.target.value))}
                placeholder="87.500"
                className="w-full h-[44px] px-3 rounded-xl border border-cashly-border bg-cashly-bg font-num text-sm font-bold text-cashly-ink focus:border-primary-700 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="rcpt-wallet" className="block text-xs font-semibold text-cashly-muted mb-1">
                Dompet
              </label>
              <select
                id="rcpt-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full h-[44px] px-3 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-700 focus:bg-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="rcpt-cat" className="block text-xs font-semibold text-cashly-muted mb-1">
                Kategori
              </label>
              <select
                id="rcpt-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-[44px] px-3 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-700 focus:bg-white"
              >
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="rcpt-date" className="block text-xs font-semibold text-cashly-muted mb-1">
                Tanggal
              </label>
              <div className="relative w-full min-w-0 overflow-hidden rounded-xl">
                <input
                  id="rcpt-date"
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="date-input-field pl-3.5 pr-10 rounded-xl border border-cashly-border bg-cashly-bg text-sm text-primary-900 focus:border-primary-700 focus:bg-white"
                />
                <Calendar
                  className="w-4 h-4 text-cashly-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="rcpt-note" className="block text-xs font-semibold text-cashly-muted mb-1">
                Catatan item (opsional)
              </label>
              <input
                id="rcpt-note"
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Ringkasan belanja"
                className="w-full h-[44px] px-3 rounded-xl border border-cashly-border bg-cashly-bg text-sm focus:border-primary-700 focus:bg-white"
              />
            </div>
          </div>

          <AntiBoncosBanner warnings={warnings} />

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
            disabled={saving || scanning}
            className="w-full min-h-[48px] rounded-[14px] emerald-cta text-white font-heading font-semibold text-sm transition-all disabled:opacity-50"
          >
            {saving
              ? 'Menyimpan...'
              : warnings.length > 0
                ? 'Tetap Simpan Transaksi'
                : 'Konfirmasi & Simpan'}
          </button>
        </form>
      )}
    </Modal>
  )
}
