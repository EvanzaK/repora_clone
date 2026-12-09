import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  ChevronRight,
  PenLine,
  RotateCcw,
  Send,
  X,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { DraftTransaction, TransactionType } from '../types'
import { formatRupiah, formatRupiahInput, parseRupiahInput } from '../lib/format'
import { ManualTxModal } from '../components/ManualTxModal'
import { CashlyBotMascot } from '../components/BrandMark'

const RECOMMENDED_PROMPTS = [
  { label: 'Tips mengatur keuangan', text: 'Tips mengatur keuangan harian biar lebih hemat' },
  { label: 'Analisis pengeluaran bulan ini', text: 'aku boros di mana bulan ini?' },
  { label: 'Catat kopi 18rb pakai GoPay', text: 'kopi 18rb pakai gopay' },
  { label: 'Transfer 100rb BCA ke GoPay', text: 'transfer 100rb dari bca ke gopay' },
]

interface DraftCardListProps {
  messageId: string
  drafts: DraftTransaction[]
  status: 'draf' | 'dikonfirmasi' | 'batal'
}

const DraftConfirmationCard: React.FC<DraftCardListProps> = ({ messageId, drafts, status }) => {
  const { wallets, categories, confirmAIDrafts, cancelAIDraft } = useCashly()
  const [items, setItems] = useState<DraftTransaction[]>(drafts)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const confirmingRef = useRef(false)

  const updateItem = (idx: number, patch: Partial<DraftTransaction>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  const handleConfirm = async () => {
    if (confirmingRef.current) return
    confirmingRef.current = true
    setSaveError('')
    setSaving(true)
    try {
      await confirmAIDrafts(messageId, items)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.')
    } finally {
      confirmingRef.current = false
      setSaving(false)
    }
  }

  if (status === 'dikonfirmasi') {
    return (
      <div className="mt-2.5 p-3 rounded-xl bg-primary-50 border border-primary-200 text-xs text-primary-700 font-semibold flex items-center gap-2">
        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
        Dikonfirmasi dan disimpan ({items.length} transaksi)
      </div>
    )
  }

  if (status === 'batal') {
    return (
      <div className="mt-2.5 p-2.5 rounded-xl bg-cashly-bg border border-cashly-border text-xs text-cashly-muted">
        Draf dibatalkan.
      </div>
    )
  }

  return (
    <div className="mt-3 space-y-2.5">
      {items.map((item, idx) => {
        const filteredCats = categories.filter(
          (c) => c.tipe === (item.tipe === 'masuk' ? 'masuk' : 'keluar')
        )
        return (
          <div
            key={item.id}
            className="p-3 rounded-xl bg-cashly-bg border border-cashly-border space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <select
                  aria-label={`Tipe transaksi ${idx + 1}`}
                  value={item.tipe}
                  onChange={(e) => {
                    const nextType = e.target.value as TransactionType
                    const nextCats = categories.filter(
                      (c) => c.tipe === (nextType === 'masuk' ? 'masuk' : 'keluar')
                    )
                    updateItem(idx, {
                      tipe: nextType,
                      category_id: nextType === 'transfer' ? null : nextCats[0]?.id || null,
                      kategori_nama:
                        nextType === 'transfer' ? 'Transfer' : nextCats[0]?.nama || 'Lainnya',
                    })
                  }}
                  className={`min-h-[36px] text-xs font-bold px-2.5 rounded-lg border ${
                    item.tipe === 'masuk'
                      ? 'bg-[#DCFCE7] border-emerald-200 text-cashly-income'
                      : item.tipe === 'keluar'
                        ? 'bg-[#FEE2E2] border-rose-200 text-cashly-expense'
                        : 'bg-primary-100 border-primary-200 text-primary-700'
                  }`}
                >
                  <option value="keluar">Pengeluaran</option>
                  <option value="masuk">Pemasukan</option>
                  <option value="transfer">Transfer</option>
                </select>
                {(item.perlu_cek_dompet || item.perlu_cek_kategori) && (
                  <span className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-[#FEF3C7] text-[#92400E] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Cek lagi
                  </span>
                )}
              </div>

              <input
                aria-label={`Tanggal transaksi ${idx + 1}`}
                type="date"
                value={item.tanggal}
                onChange={(e) => updateItem(idx, { tanggal: e.target.value })}
                className="min-h-[36px] max-w-full box-border text-xs bg-white px-2 rounded-lg border border-cashly-border text-cashly-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                aria-label={`Judul transaksi ${idx + 1}`}
                type="text"
                value={item.judul}
                onChange={(e) => updateItem(idx, { judul: e.target.value })}
                placeholder="Judul transaksi"
                className="min-w-0 w-full min-h-[42px] px-2.5 py-2 rounded-lg bg-white border border-cashly-border text-xs font-semibold text-cashly-ink"
              />
              <input
                aria-label={`Nominal transaksi ${idx + 1}`}
                type="text"
                inputMode="numeric"
                value={item.nominal > 0 ? formatRupiahInput(item.nominal) : ''}
                placeholder="0"
                onChange={(e) =>
                  updateItem(idx, { nominal: Math.max(0, parseRupiahInput(e.target.value)) })
                }
                className="min-w-0 w-full min-h-[42px] px-2.5 py-2 rounded-lg bg-white border border-cashly-border font-num text-xs font-bold text-right text-cashly-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                aria-label={`Dompet transaksi ${idx + 1}`}
                value={item.wallet_id || ''}
                onChange={(e) => {
                  const w = wallets.find((x) => x.id === e.target.value)
                  updateItem(idx, {
                    wallet_id: e.target.value,
                    dompet_nama: w?.nama || '',
                    perlu_cek_dompet: false,
                  })
                }}
                className="min-w-0 w-full min-h-[42px] px-2.5 py-1.5 rounded-lg bg-white border border-cashly-border text-xs text-cashly-ink"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nama}
                  </option>
                ))}
              </select>

              {item.tipe === 'transfer' ? (
                <select
                  aria-label={`Dompet tujuan transaksi ${idx + 1}`}
                  value={item.wallet_tujuan_id || ''}
                  onChange={(e) => {
                    const w = wallets.find((x) => x.id === e.target.value)
                    updateItem(idx, {
                      wallet_tujuan_id: e.target.value,
                      dompet_tujuan_nama: w?.nama || '',
                      perlu_cek_dompet: false,
                    })
                  }}
                  className="min-w-0 w-full min-h-[42px] px-2.5 py-1.5 rounded-lg bg-white border border-cashly-border text-xs text-cashly-ink"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      Ke {w.nama}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label={`Kategori transaksi ${idx + 1}`}
                  value={item.category_id || ''}
                  onChange={(e) => {
                    const c = categories.find((x) => x.id === e.target.value)
                    updateItem(idx, {
                      category_id: e.target.value,
                      kategori_nama: c?.nama || '',
                      perlu_cek_kategori: false,
                    })
                  }}
                  className="min-w-0 w-full min-h-[42px] px-2.5 py-1.5 rounded-lg bg-white border border-cashly-border text-xs text-cashly-ink"
                >
                  {filteredCats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nama}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )
      })}

      {saveError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense"
        >
          Gagal menyimpan: {saveError}
        </div>
      )}

      <div className="pt-1 space-y-2.5">
        <div className="flex items-center justify-between px-1 text-xs">
          <span className="text-cashly-muted font-medium">
            {items.length > 1 ? `Total ${items.length} transaksi` : 'Total catatan'}
          </span>
          <span className="font-num font-bold text-cashly-ink">
            {formatRupiah(items.reduce((s, i) => s + i.nominal, 0))}
          </span>
        </div>

        <div className="grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            onClick={() => cancelAIDraft(messageId)}
            className="min-h-[44px] px-3.5 rounded-xl bg-white border border-cashly-border text-xs font-semibold text-cashly-muted hover:text-cashly-expense flex items-center justify-center gap-1.5 shrink-0 transition-colors"
          >
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Batal</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirm}
            className="min-w-0 min-h-[44px] px-4 py-2 rounded-xl emerald-cta text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {saving ? 'Menyimpan...' : items.length > 1 ? 'Simpan Semua' : 'Konfirmasi & Simpan'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g)
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-cashly-ink">
          {p.slice(2, -2)}
        </strong>
      )
    }
    if (p.startsWith('*') && p.endsWith('*')) {
      return (
        <em key={i} className="italic">
          {p.slice(1, -1)}
        </em>
      )
    }
    return <React.Fragment key={i}>{p}</React.Fragment>
  })
}

export const AIAssistantPage: React.FC = () => {
  const { aiMessages, aiSending, aiDailyUsed, aiDailyLimit, sendAIMessage, clearAIChat } =
    useCashly()
  const [input, setInput] = useState('')
  const [manualFallbackNote, setManualFallbackNote] = useState('')
  const [manualOpen, setManualOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const hasUserMessages = aiMessages.some((m) => m.role === 'user')

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [aiMessages, aiSending])

  const submitPrompt = async (text: string) => {
    if (!text.trim() || aiSending) return
    setInput('')
    await sendAIMessage(text)
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitPrompt(input)
  }

  return (
    <div className="flex flex-col ai-chat-shell">
      {/* Header matching 08 - Cashly AI v2 */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-heading text-[22px] font-bold text-cashly-ink truncate">Rupera AI</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-semibold shrink-0">
            Beta
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-medium text-cashly-muted bg-white border border-[#EDF2F5] px-2.5 py-1 rounded-full">
            <b className="font-num font-semibold text-cashly-ink">{aiDailyUsed}</b>/{aiDailyLimit}
          </span>
          <button
            type="button"
            onClick={clearAIChat}
            className="w-9 h-9 rounded-full bg-white border border-[#E6EEF0] text-cashly-muted hover:text-primary-700 hover:bg-primary-50 flex items-center justify-center transition-colors"
            aria-label="Mulai percakapan baru"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Interactive Welcome Stage OR Active Conversation */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 pb-3">
        {!hasUserMessages ? (
          <div className="flex flex-col items-center pt-2 pb-2">
            {/* Pure-Vector Friendly Cashly AI Mascot */}
            <CashlyBotMascot size={104} />

            {/* Friendly Greeting Bubble */}
            <div className="mt-4 w-full max-w-[330px] rounded-[20px] bg-[#EEF4F7] px-5 py-4 text-center">
              <p className="font-heading font-semibold text-[14.5px] text-cashly-ink">
                Halo! Aku Rupera AI
              </p>
              <p className="text-[13px] text-cashly-muted mt-1 leading-relaxed">
                Ada yang bisa aku bantu hari ini? Catat transaksi atau tanyakan laporanmu langsung lewat chat.
              </p>
            </div>

            {/* Rekomendasi Pertanyaan Interactive Cards */}
            <div className="mt-6 w-full space-y-2.5">
              <h2 className="font-heading text-[13.5px] font-semibold text-cashly-ink px-1">
                Rekomendasi Pertanyaan
              </h2>
              <div className="space-y-2">
                {RECOMMENDED_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={aiSending}
                    onClick={() => void submitPrompt(item.text)}
                    className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-[#EDF2F5] shadow-card hover:border-primary-200 hover:bg-primary-50/60 flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <span className="text-[13px] font-medium text-cashly-ink">{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-cashly-muted shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          aiMessages.map((msg) => {
            const isUser = msg.role === 'user'
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-[20px] px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-primary-700 text-white rounded-br-md shadow-sm'
                      : 'bg-white text-cashly-ink border border-[#EDF2F5] shadow-card rounded-bl-md'
                  }`}
                >
                  <div className="whitespace-pre-line">
                    {isUser ? msg.isi : renderFormattedText(msg.isi)}
                  </div>

                  {msg.drafts && msg.drafts.length > 0 && msg.status !== 'info' && (
                    <DraftConfirmationCard
                      messageId={msg.id}
                      drafts={msg.drafts}
                      status={msg.status}
                    />
                  )}

                  {msg.fallbackText && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualFallbackNote(msg.fallbackText || '')
                        setManualOpen(true)
                      }}
                      className="mt-2.5 w-full min-h-[42px] rounded-xl bg-primary-100 text-primary-700 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-primary-200/70"
                    >
                      <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                      Catat Manual Sekarang
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}

        {aiSending && (
          <div className="flex justify-start" role="status" aria-live="polite">
            <div className="bg-white border border-[#EDF2F5] shadow-card rounded-2xl rounded-bl-md px-4 py-3 text-xs text-cashly-muted">
              Menyiapkan jawaban Rupera AI...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Rounded Pill Chat Composer matching 08 - Cashly AI v2 */}
      <form
        onSubmit={handleSend}
        className="bg-white rounded-full p-1.5 pl-4 border border-[#E2E8F0] shadow-card flex items-center gap-2"
      >
        <label htmlFor="ai-chat-input" className="sr-only">
          Tanyakan sesuatu ke Rupera AI
        </label>
        <input
          id="ai-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tanyakan sesuatu..."
          className="flex-1 min-w-0 min-h-[42px] text-sm bg-transparent text-cashly-ink placeholder:text-[#94A3B8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || aiSending}
          className="w-10 h-10 rounded-full emerald-fab text-white flex items-center justify-center transition-transform hover:scale-105 disabled:opacity-40 shrink-0"
          aria-label="Kirim pesan ke Rupera AI"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      <ManualTxModal
        open={manualOpen}
        initialNote={manualFallbackNote}
        onClose={() => setManualOpen(false)}
      />
    </div>
  )
}
