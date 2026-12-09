export interface ReceiptBreakdown {
  total_item?: number
  subtotal?: number
  diskon?: number
  pajak?: number
  tunai?: number
  kembalian?: number
}

export interface ReceiptScanResult {
  judul: string
  nominal: number
  tanggal: string
  kategori_nama: string
  catatan: string
  item_count?: number
  breakdown?: ReceiptBreakdown
  provider: 'vision' | 'manual_fallback'
  errorDetail?: string
}

/**
 * Compresses a receipt photo on-device (max 1600px, JPEG 0.85) so tall
 * Indonesian thermal receipts keep crisp readable numbers while staying fast.
 */
export async function compressImageToDataUrl(file: File, maxDim = 1600, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
