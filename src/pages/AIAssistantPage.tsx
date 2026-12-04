import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  MessageSquareText,
  PenLine,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useCashly } from '../context/CashlyContext'
import { DraftTransaction, TransactionType } from '../types'
import { formatRupiah } from '../lib/format'
import { ManualTxModal } from '../components/ManualTxModal'

const QUICK_PROMPTS = [
  'kopi 18rb pakai gopay',
  'beli bensin 20rb bca, parkir 2rb tunai',
  'gajian 5jt masuk bca',
  'transfer tunai 100rb ke gopay',
  'aku boros di mana bulan ini?',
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

  const updateItem = (idx: number, patch: Partial<DraftTransaction>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  const handleConfirm = async () => {
    setSaveError('')
    setSaving(true)
    try {
      await confirmAIDrafts(messageId, items)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.')
    } finally {
      setSaving(false)
    }
  }

  if (status === 'dikonfirmasi') {
    return (
      <div className="mt-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-cashly-income font-semibold flex items-center gap-2">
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
                  onChange={(e) => updateItem(idx, { tipe: e.target.value as TransactionType })}
                  className={`min-h-[36px] text-xs font-bold px-2.5 rounded-md border ${
                    item.tipe === 'masuk'
                      ? 'bg-emerald-50 border-emerald-200 text-cashly-income'
                      : item.tipe === 'keluar'
                        ? 'bg-rose-50 border-rose-200 text-cashly-expense'
                        : 'bg-primary-50 border-primary-200 text-primary-700'
                  }`}
                >
                  <option value="keluar">Pengeluaran</option>
                  <option value="masuk">Pemasukan</option>
                  <option value="transfer">Transfer</option>
                </select>
                {(item.perlu_cek_dompet || item.perlu_cek_kategori) && (
                  <span className="text-[11px] font-semibold px-2 py-1 rounded-md bg-amber-100 text-cashly-warning flex items-center gap-1">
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
                className="min-h-[36px] max-w-full box-border text-xs bg-white px-2 rounded-lg border border-cashly-border text-primary-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                aria-label={`Judul transaksi ${idx + 1}`}
                type="text"
                value={item.judul}
                onChange={(e) => updateItem(idx, { judul: e.target.value })}
                placeholder="Judul transaksi"
                className="min-w-0 w-full min-h-[44px] px-2.5 py-2 rounded-lg bg-white border border-cashly-border text-xs font-semibold text-primary-900"
              />
              <input
                aria-label={`Nominal transaksi ${idx + 1}`}
                type="number"
                value={item.nominal}
                onChange={(e) => updateItem(idx, { nominal: Math.max(0, Number(e.target.value) || 0) })}
                className="min-w-0 w-full min-h-[44px] px-2.5 py-2 rounded-lg bg-white border border-cashly-border font-num text-xs font-bold text-right text-primary-900"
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
                className="min-w-0 w-full min-h-[44px] px-2.5 py-1.5 rounded-lg bg-white border border-cashly-border text-xs text-primary-900"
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
                  className="min-w-0 w-full min-h-[44px] px-2.5 py-1.5 rounded-lg bg-white border border-cashly-border text-xs text-primary-900"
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
                  className="min-w-0 w-full min-h-[44px] px-2.5 py-1.5 rounded-lg bg-white border border-cashly-border text-xs text-primary-900"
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
        <div role="alert" className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-cashly-expense">
          Gagal menyimpan: {saveError}
        </div>
      )}

      <div className="pt-1 space-y-2.5">
        <div className="flex items-center justify-between px-1 text-xs">
          <span className="text-cashly-muted font-medium">
            {items.length > 1 ? `Total ${items.length} transaksi` : 'Total catatan'}
          </span>
          <span className="font-num font-bold text-primary-900">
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
            className="min-w-0 min-h-[44px] px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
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
        <strong key={i} className="font-bold text-primary-900">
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
  const { aiMessages, aiSending, aiDailyUsed, aiDailyLimit, mode, sendAIMessage, clearAIChat } =
    useCashly()
  const [input, setInput] = useState('')
  const [manualFallbackNote, setManualFallbackNote] = useState('')
  const [manualOpen, setManualOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' })
  }, [aiMessages, aiSending])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || aiSending) return
    const text = input
    setInput('')
    await sendAIMessage(text)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-3.5 border border-cashly-border mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary-900 text-white flex items-center justify-center shrink-0">
            <MessageSquareText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-primary-900">Cashly AI</h1>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary-50 border border-primary-200 text-primary-700 inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                {mode === 'supabase' ? 'Cloudflare AI (ZDR)' : 'Parser Lokal'}
              </span>
            </div>
            <p className="text-xs text-cashly-muted">
              Kuota hari ini: <b className="font-num text-primary-900">{aiDailyUsed}</b>/{aiDailyLimit} pesan
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={clearAIChat}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-cashly-bg text-cashly-muted hover:text-cashly-expense flex items-center justify-center transition-colors shrink-0"
          aria-label="Bersihkan riwayat chat"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 pb-2">
        {aiMessages.map((msg) => {
          const isUser = msg.role === 'user'
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-primary-500 text-white rounded-br-sm'
                    : 'bg-white text-primary-900 border border-cashly-border rounded-bl-sm'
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
                    className="mt-2.5 w-full min-h-[44px] rounded-xl bg-primary-50 border border-primary-200 text-primary-700 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-primary-100"
                  >
                    <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Catat Manual Sekarang
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {aiSending && (
          <div className="flex justify-start" role="status" aria-live="polite">
            <div className="bg-white border border-cashly-border rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-cashly-muted">
              Menyiapkan draf catatan...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => setInput(prompt)}
            className="shrink-0 min-h-[36px] px-3 rounded-lg bg-white border border-cashly-border text-xs font-medium text-primary-700 hover:bg-primary-50 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Input */}
      <form
        onSubmit={handleSend}
        className="bg-white rounded-xl p-1.5 pl-3.5 border border-cashly-border flex items-center gap-2"
      >
        <label htmlFor="ai-chat-input" className="sr-only">
          Ketik pesan transaksi
        </label>
        <input
          id="ai-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik mis. makan siang 25rb gopay..."
          className="flex-1 min-h-[44px] text-sm bg-transparent text-primary-900 placeholder:text-cashly-muted"
        />
        <button
          type="submit"
          disabled={!input.trim() || aiSending}
          className="min-w-[44px] min-h-[44px] rounded-lg bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center transition-colors disabled:opacity-40 shrink-0"
          aria-label="Kirim pesan ke Cashly AI"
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
