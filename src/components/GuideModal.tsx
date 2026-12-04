import React from 'react'
import { MessageSquareText, ShieldCheck } from 'lucide-react'
import { Modal } from './Modal'

export const GuideModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  return (
    <Modal open={open} title="Panduan Singkat Cashly." onClose={onClose}>
      <div className="space-y-3.5 text-sm text-primary-900">
        <div className="p-3.5 rounded-xl bg-cashly-bg border border-cashly-border">
          <div className="flex items-center gap-2 font-semibold text-primary-900 mb-1.5">
            <MessageSquareText className="w-4 h-4 text-primary-500" aria-hidden="true" />
            Catat Cepat Lewat Chat
          </div>
          <p className="text-xs text-cashly-muted mb-2 leading-relaxed">
            Tekan tombol tambah (+) di navigasi bawah, pilih Chat AI, lalu kirim pesan bebas:
          </p>
          <ul className="space-y-1 text-xs text-primary-900 list-disc pl-4">
            <li>&ldquo;kopi 18rb pakai gopay&rdquo;</li>
            <li>&ldquo;beli bensin 20rb bca, parkir 2rb tunai&rdquo;</li>
            <li>&ldquo;kemarin gajian 5jt masuk bca&rdquo;</li>
            <li>&ldquo;transfer tunai 200rb ke mandiri&rdquo;</li>
            <li>&ldquo;aku boros di mana bulan ini?&rdquo;</li>
          </ul>
        </div>

        <div className="p-3.5 rounded-xl bg-cashly-bg border border-cashly-border">
          <div className="flex items-center gap-2 font-semibold text-primary-900 mb-1">
            <ShieldCheck className="w-4 h-4 text-cashly-income" aria-hidden="true" />
            Konfirmasi Wajib dan Mode Privasi
          </div>
          <p className="text-xs text-cashly-muted leading-relaxed">
            Setiap hasil chat muncul sebagai kartu konfirmasi yang bisa kamu edit atau batalkan
            sebelum saldo berubah. Aktifkan ikon kunci untuk menyembunyikan seluruh nominal saat
            berada di tempat umum.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full min-h-[44px] rounded-xl bg-primary-900 hover:bg-primary-800 text-white font-semibold text-sm transition-colors"
      >
        Tutup Panduan
      </button>
    </Modal>
  )
}
