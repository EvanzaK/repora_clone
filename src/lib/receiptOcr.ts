import { Wallet } from '../types'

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
  metode_bayar?: string
  dompet_nama?: string
  catatan: string
  item_count?: number
  breakdown?: ReceiptBreakdown
  provider: 'vision' | 'manual_fallback'
  errorDetail?: string
}

const BRAND_ALIASES: Array<{ keywords: string[]; walletPatterns: string[] }> = [
  { keywords: ['gopay', 'go-pay', 'gojek'], walletPatterns: ['gopay', 'go-pay'] },
  { keywords: ['ovo'], walletPatterns: ['ovo'] },
  { keywords: ['dana'], walletPatterns: ['dana'] },
  { keywords: ['shopeepay', 'spay', 'shopee pay'], walletPatterns: ['shopeepay', 'spay'] },
  { keywords: ['linkaja', 'link aja'], walletPatterns: ['linkaja'] },
  { keywords: ['bca', 'flazz'], walletPatterns: ['bca', 'flazz'] },
  { keywords: ['mandiri', 'livin', 'e-money', 'emoney'], walletPatterns: ['mandiri', 'livin', 'emoney'] },
  { keywords: ['bri', 'brimo', 'brizzi'], walletPatterns: ['bri', 'brimo'] },
  { keywords: ['bni', 'wondr', 'tapcash'], walletPatterns: ['bni', 'wondr'] },
  { keywords: ['bsi', 'byond'], walletPatterns: ['bsi'] },
  { keywords: ['cimb', 'octo'], walletPatterns: ['cimb', 'octo'] },
  { keywords: ['jago'], walletPatterns: ['jago'] },
  { keywords: ['seabank', 'sea bank'], walletPatterns: ['seabank', 'sea bank'] },
  { keywords: ['blu'], walletPatterns: ['blu'] },
  { keywords: ['krom'], walletPatterns: ['krom'] },
  { keywords: ['jenius', 'btpn', 'smbc'], walletPatterns: ['jenius', 'btpn'] },
  { keywords: ['danamon'], walletPatterns: ['danamon'] },
  { keywords: ['permata'], walletPatterns: ['permata'] },
  { keywords: ['btn'], walletPatterns: ['btn'] },
  { keywords: ['mega'], walletPatterns: ['mega'] },
  { keywords: ['ocbc'], walletPatterns: ['ocbc'] },
  { keywords: ['uob'], walletPatterns: ['uob'] },
  { keywords: ['maybank'], walletPatterns: ['maybank'] },
  { keywords: ['panin'], walletPatterns: ['panin'] },
]

/**
 * Deterministically maps receipt payment info (`metode_bayar`, `dompet_nama`, `kembalian`)
 * to the best matching user wallet (e.g. "Tunai" -> wallet with tipe === 'tunai' like "Cash").
 */
export function matchWalletFromReceipt(
  parsed: ReceiptScanResult,
  wallets: Wallet[],
  fallbackWalletId: string
): string {
  if (wallets.length === 0) return fallbackWalletId

  const metode = (parsed.metode_bayar || '').trim().toLowerCase()
  const suggestedName = (parsed.dompet_nama || '').trim().toLowerCase()
  const combined = `${metode} ${suggestedName}`.trim()
  const hasKembalian = (parsed.breakdown?.kembalian || 0) > 0

  const isCreditHint = /\b(kredit|credit|cc|visa|mastercard|jcb|amex)\b/i.test(combined)
  const isCashHint = /\b(tunai|cash|kas|uang tunai)\b/i.test(combined) || (hasKembalian && !metode)

  // 1. Jika struk jelas menyebut Cash / Tunai (atau ada kembalian tanpa metode non-tunai), utamakan dompet tunai
  if (isCashHint && !/\b(non\s*tunai|non-tunai|qris|debit|kredit|transfer|gopay|ovo|dana|shopeepay)\b/i.test(metode)) {
    const exactCash =
      wallets.find((w) => suggestedName && w.nama.toLowerCase() === suggestedName && w.tipe === 'tunai') ||
      wallets.find((w) => w.tipe === 'tunai') ||
      wallets.find((w) => /\b(cash|tunai|kas)\b/i.test(w.nama))
    if (exactCash) return exactCash.id
  }

  // 2. Cocokkan langsung nama dompet yang direkomendasikan AI (exact match)
  if (suggestedName) {
    const exact = wallets.find((w) => w.nama.toLowerCase() === suggestedName)
    if (exact) return exact.id
  }

  // 3. Cocokkan merek bank / e-wallet spesifik yang tertulis di struk
  for (const brand of BRAND_ALIASES) {
    const matchedInReceipt = brand.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(combined))
    if (!matchedInReceipt) continue
    const brandMatches = wallets.filter((w) =>
      brand.walletPatterns.some((p) => w.nama.toLowerCase().includes(p))
    )
    if (brandMatches.length > 0) {
      if (isCreditHint) {
        const cc = brandMatches.find((w) => w.tipe === 'kartu_kredit')
        if (cc) return cc.id
      }
      const nonCc = brandMatches.find((w) => w.tipe !== 'kartu_kredit')
      return (nonCc || brandMatches[0]).id
    }
  }

  // 4. Cocokkan tipe generik (Kartu Kredit, E-Wallet / QRIS, Debit / Bank)
  if (isCreditHint) {
    const cc = wallets.find((w) => w.tipe === 'kartu_kredit')
    if (cc) return cc.id
  }

  if (/\b(qris|ewallet|e-wallet|dompet digital|gopay|ovo|dana|shopeepay|linkaja)\b/i.test(combined)) {
    const defaultW = wallets.find((w) => w.id === fallbackWalletId)
    if (defaultW && defaultW.tipe === 'ewallet') return defaultW.id
    const ew = wallets.find((w) => w.tipe === 'ewallet')
    if (ew) return ew.id
  }

  if (/\b(debit|bank|transfer|tf|va|virtual account|edc|non\s*tunai|non-tunai)\b/i.test(combined)) {
    const defaultW = wallets.find((w) => w.id === fallbackWalletId)
    if (defaultW && defaultW.tipe === 'bank') return defaultW.id
    const bank = wallets.find((w) => w.tipe === 'bank')
    if (bank) return bank.id
  }

  // 5. Fallback substring pada nama dompet user
  if (metode) {
    const partial = wallets.find(
      (w) => metode.includes(w.nama.toLowerCase()) || w.nama.toLowerCase().includes(metode)
    )
    if (partial) return partial.id
  }

  return fallbackWalletId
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
