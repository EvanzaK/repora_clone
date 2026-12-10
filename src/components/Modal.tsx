import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { registerOverlay, unregisterOverlay } from '../lib/systemBar'

interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
}

export const Modal: React.FC<ModalProps> = ({ open, title, onClose, children }) => {
  const [stackDepth, setStackDepth] = useState(1)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const depth = registerOverlay()
    setStackDepth(depth)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      unregisterOverlay()
    }
  }, [open])

  if (!open) return null

  const overlayContent = (
    <div
      className={`fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 ${
        stackDepth > 1 ? 'z-[70] bg-[#0F172A]/20' : 'z-[60] bg-[#0F172A]/45'
      }`}
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[24px] shadow-modal border border-[#EDF2F5] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-heading text-lg font-bold text-cashly-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-cashly-bg hover:bg-primary-100 active:bg-primary-200 flex items-center justify-center text-cashly-ink transition-colors"
            aria-label="Tutup dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(overlayContent, document.body) : overlayContent
}
