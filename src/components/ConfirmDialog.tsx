import React from 'react'
import { Modal } from './Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  loading?: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal open={open} title={title} onClose={loading ? () => {} : onCancel}>
      <div className="space-y-4">
        <p className="text-sm text-primary-900 leading-relaxed">{description}</p>
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-cashly-expense">
            {error}
          </div>
        )}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl bg-cashly-bg border border-cashly-border text-sm font-semibold text-primary-900 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="flex-1 min-h-[44px] rounded-xl bg-cashly-expense text-white text-sm font-bold disabled:opacity-50"
          >
            {loading ? 'Menghapus...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
