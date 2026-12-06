import React from 'react'
import { ArrowRight, Trash2 } from 'lucide-react'
import { Category, Transaction, Wallet } from '../types'
import { formatDateReadable, formatRupiah } from '../lib/format'
import { Modal } from './Modal'
import { CategoryBadgeIcon } from './BrandMark'

interface TransactionDetailModalProps {
  tx: Transaction | null
  wallets: Wallet[]
  categories: Category[]
  onClose: () => void
  onDelete?: (tx: Transaction) => void
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  tx,
  wallets,
  categories,
  onClose,
  onDelete,
}) => {
  if (!tx) return null

  const cat = categories.find((c) => c.id === tx.category_id)
  const walFrom = wallets.find((w) => w.id === tx.wallet_id)
  const walTo = tx.wallet_tujuan_id ? wallets.find((w) => w.id === tx.wallet_tujuan_id) : null

  const typeLabel =
    tx.tipe === 'masuk' ? 'Pemasukan' : tx.tipe === 'keluar' ? 'Pengeluaran' : 'Transfer'
  const typeBadgeClass =
    tx.tipe === 'masuk'
      ? 'bg-[#DCFCE7] text-cashly-income'
      : tx.tipe === 'keluar'
        ? 'bg-[#FEE2E2] text-cashly-expense'
        : 'bg-primary-100 text-primary-700'

  return (
    <Modal open={Boolean(tx)} title="Detail Transaksi" onClose={onClose}>
      <div className="space-y-4">
        {/* Top summary */}
        <div className="flex flex-col items-center text-center pt-1 pb-3 border-b border-[#EDF2F5]">
          <CategoryBadgeIcon name={cat?.nama || tx.judul} tipe={tx.tipe} />
          <h3 className="mt-3 font-heading text-base font-semibold text-cashly-ink break-words max-w-full">
            {tx.judul}
          </h3>
          <div
            className={`mt-1 font-num text-2xl font-bold ${
              tx.tipe === 'masuk'
                ? 'text-cashly-income'
                : tx.tipe === 'keluar'
                  ? 'text-cashly-expense'
                  : 'text-cashly-ink'
            }`}
          >
            {tx.tipe === 'masuk' ? '+' : tx.tipe === 'keluar' ? '-' : ''}
            {formatRupiah(tx.nominal)}
          </div>
          <span className={`mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${typeBadgeClass}`}>
            {typeLabel}
          </span>
        </div>

        {/* Full untruncated detail rows */}
        <div className="space-y-3 text-xs">
          <div className="flex items-start justify-between gap-4">
            <span className="text-cashly-muted shrink-0">Tanggal</span>
            <span className="font-semibold text-cashly-ink text-right">
              {formatDateReadable(tx.tanggal)}
            </span>
          </div>

          {tx.tipe === 'transfer' ? (
            <div className="p-3 rounded-2xl bg-cashly-bg border border-[#EDF2F5] space-y-1.5">
              <div className="text-[11px] font-medium text-cashly-muted">Alur Transfer</div>
              <div className="flex items-center flex-wrap gap-1.5 font-heading font-semibold text-[13px] text-cashly-ink">
                <span>{walFrom?.nama || 'Dompet asal'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-primary-700 shrink-0" aria-hidden="true" />
                <span>{walTo?.nama || 'Dompet tujuan'}</span>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4">
                <span className="text-cashly-muted shrink-0">Kategori</span>
                <span className="font-semibold text-cashly-ink text-right break-words">
                  {cat?.nama || 'Lainnya'}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-cashly-muted shrink-0">Dompet</span>
                <span className="font-semibold text-cashly-ink text-right break-words">
                  {walFrom?.nama || '-'}
                </span>
              </div>
            </>
          )}

          {tx.catatan && tx.catatan !== tx.judul && (
            <div className="p-3 rounded-2xl bg-cashly-bg border border-[#EDF2F5] space-y-1">
              <div className="text-[11px] font-medium text-cashly-muted">Catatan</div>
              <p className="text-xs text-cashly-ink leading-relaxed break-words">{tx.catatan}</p>
            </div>
          )}
        </div>

        {onDelete && (
          <div className="pt-2 border-t border-[#EDF2F5]">
            <button
              type="button"
              onClick={() => {
                onClose()
                onDelete(tx)
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#FEE2E2]/80 hover:bg-[#FEE2E2] text-cashly-expense font-heading font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Hapus Transaksi
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
