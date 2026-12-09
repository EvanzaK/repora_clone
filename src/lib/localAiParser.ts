import { Category, DraftTransaction, Transaction, Wallet } from '../types'
import { formatRupiah, getTodayISO, offsetDaysISO } from './format'
import { generateId } from './id'

interface LocalParseResult {
  mode: 'draft' | 'question' | 'advice'
  reply: string
  drafts: DraftTransaction[]
}

const KEYWORD_CATEGORY_MAP: Array<{ keywords: string[]; category: string }> = [
  { keywords: ['kopi', 'coffee', 'jajan', 'snack', 'boba', 'es teh', 'matcha', 'kafe'], category: 'Kopi & Jajan' },
  { keywords: ['makan', 'sarapan', 'lunch', 'dinner', 'warteg', 'nasi', 'bakso', 'mie', 'ayam', 'soto', 'gofood', 'grabfood', 'shopeefood'], category: 'Makan & Minum' },
  { keywords: ['belanja mingguan', 'sayur', 'buah', 'beras', 'supermarket', 'indomaret', 'alfamart', 'sembako', 'bahan'], category: 'Bahan Makanan' },
  { keywords: ['bensin', 'pertalite', 'pertamax', 'parkir', 'tol', 'flazz', 'emoney', 'ojol', 'gojek', 'grab', 'kereta', 'krl', 'mrt', 'transjakarta', 'bus', 'transport'], category: 'Transportasi' },
  { keywords: ['kost', 'kos', 'kontrakan', 'sewa', 'rumah'], category: 'Biaya Sewa' },
  { keywords: ['listrik', 'pln', 'token', 'air', 'pam', 'pdam', 'gas'], category: 'Listrik & Air' },
  { keywords: ['wifi', 'internet', 'kuota', 'pulsa', 'paket data', 'indihome', 'biznet'], category: 'Wifi & Kuota' },
  { keywords: ['obat', 'dokter', 'apotek', 'klinik', 'vitamin', 'kesehatan', 'rs'], category: 'Kesehatan' },
  { keywords: ['nonton', 'bioskop', 'netflix', 'spotify', 'game', 'hiburan', 'konser'], category: 'Hiburan' },
  { keywords: ['baju', 'sepatu', 'shopee', 'tokopedia', 'lazada', 'beli', 'belanja'], category: 'Belanja' },
  { keywords: ['tabung', 'nabung', 'sisihkan', 'dana darurat'], category: 'Tabungan' },
  { keywords: ['invest', 'reksadana', 'saham', 'emas', 'bibit', 'crypto'], category: 'Investasi' },
  { keywords: ['gaji', 'gajian', 'salary', 'thr'], category: 'Gaji' },
  { keywords: ['bonus', 'freelance', 'proyek', 'project', 'komisi', 'dividen', 'tip'], category: 'Bonus & Freelance' },
]

function parseNominal(segment: string): number | null {
  const lower = segment.toLowerCase().replace(/rp\.?\s*/g, '')
  // Match patterns like 4,5jt / 1.5 juta / 25rb / 18k / 150.000 / 25000
  const unitMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)\b/)
  if (unitMatch) {
    const rawNum = parseFloat(unitMatch[1].replace(',', '.'))
    const unit = unitMatch[2]
    if (unit === 'jt' || unit === 'juta') return Math.round(rawNum * 1_000_000)
    if (unit === 'rb' || unit === 'ribu' || unit === 'k') return Math.round(rawNum * 1_000)
  }

  // Plain formatted number like 400.000 or 25000
  const plainMatch = lower.match(/\b(\d{1,3}(?:\.\d{3})+|\d{4,9})\b/)
  if (plainMatch) {
    const cleaned = parseInt(plainMatch[1].replace(/\./g, ''), 10)
    if (!Number.isNaN(cleaned) && cleaned > 0) return cleaned
  }

  return null
}

function detectDate(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes('kemarin lusa') || lower.includes('2 hari lalu')) return offsetDaysISO(-2)
  if (lower.includes('kemarin')) return offsetDaysISO(-1)
  return getTodayISO()
}

function findWalletByText(text: string, wallets: Wallet[]): Wallet | undefined {
  const lower = text.toLowerCase()
  // Alias mapping
  const aliases: Record<string, string[]> = {
    tunai: ['tunai', 'cash', 'kas', 'dompet fisik'],
    gopay: ['gopay', 'go-pay'],
    ovo: ['ovo'],
    dana: ['dana'],
    shopeepay: ['shopeepay', 'spay'],
    bca: ['bca'],
    mandiri: ['mandiri'],
    bri: ['bri'],
    bni: ['bni'],
    blu: ['blu', 'blusaving'],
    krom: ['krom'],
  }

  for (const w of wallets) {
    const wLower = w.nama.toLowerCase()
    if (lower.includes(wLower)) return w
    for (const [key, list] of Object.entries(aliases)) {
      if (wLower.includes(key) && list.some((a) => new RegExp(`\\b${a}\\b`, 'i').test(lower))) {
        return w
      }
    }
  }
  return undefined
}

function findTransferWallets(text: string, wallets: Wallet[]): { from?: Wallet; to?: Wallet } {
  const lower = text.toLowerCase()
  const keParts = lower.split(/\bke\b/)
  if (keParts.length >= 2) {
    const from = findWalletByText(keParts[0], wallets)
    const to = findWalletByText(keParts.slice(1).join(' '), wallets)
    return { from, to }
  }
  return { from: findWalletByText(lower, wallets), to: undefined }
}

function guessCategory(
  segment: string,
  tipe: 'masuk' | 'keluar',
  categories: Category[]
): { category?: Category; guessed: boolean } {
  const lower = segment.toLowerCase()
  const filtered = categories.filter((c) => c.tipe === tipe)

  for (const c of filtered) {
    if (lower.includes(c.nama.toLowerCase())) {
      return { category: c, guessed: false }
    }
  }

  for (const entry of KEYWORD_CATEGORY_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      const matched = filtered.find((c) => c.nama.toLowerCase() === entry.category.toLowerCase())
      if (matched) return { category: matched, guessed: false }
    }
  }

  const fallbackOther = filtered.find((c) => /lain/i.test(c.nama))
  return { category: fallbackOther || filtered[0], guessed: true }
}

function cleanTitle(segment: string, wallets: Wallet[]): string {
  let s = segment
    .replace(/\b(kemarin lusa|kemarin|hari ini|tadi|barusan|terus|lalu|sama|dan)\b/gi, '')
    .replace(/\b(pake|pakai|via|lewat|masuk|dari|ke|transfer|setor|pindah|beli|bayar)\b/gi, '')
    .replace(/rp\.?\s*\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)?/gi, '')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)\b/gi, '')
    .replace(/\b\d{1,3}(?:\.\d{3})+\b/gi, '')
    .replace(/\b\d{4,9}\b/gi, '')

  for (const w of wallets) {
    s = s.replace(new RegExp(w.nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '')
  }
  s = s.replace(/\b(cash|tunai|bri|bca|mandiri|gopay|ovo|dana|blu)\b/gi, '')
  s = s.replace(/[,.;]+/g, ' ').replace(/\s+/g, ' ').trim()

  if (!s) return 'Transaksi'
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function parseMessageLocally(
  message: string,
  wallets: Wallet[],
  categories: Category[],
  transactions: Transaction[],
  defaultWalletId: string | null
): LocalParseResult {
  const trimmed = message.trim()
  const lower = trimmed.toLowerCase()
  const defaultWallet = wallets.find((w) => w.id === defaultWalletId) || wallets[0]

  // 1. Check if it's a question / financial advice request
  const isAdviceQuery =
    /(\?|berapa|boros|total|rekap|saran|budget|hemat|nabung|saldo|pengeluaran bulan ini|pemasukan bulan ini)/i.test(
      lower
    ) && !parseNominal(lower)

  if (isAdviceQuery) {
    const currentYM = getTodayISO().slice(0, 7)
    const monthTx = transactions.filter((t) => t.tanggal.startsWith(currentYM))
    const totalOut = monthTx.filter((t) => t.tipe === 'keluar').reduce((s, t) => s + t.nominal, 0)
    const totalIn = monthTx.filter((t) => t.tipe === 'masuk').reduce((s, t) => s + t.nominal, 0)

    // Group spending by category
    const byCat = new Map<string, number>()
    for (const tx of monthTx) {
      if (tx.tipe !== 'keluar') continue
      const cat = categories.find((c) => c.id === tx.category_id)?.nama || 'Lainnya'
      byCat.set(cat, (byCat.get(cat) || 0) + tx.nominal)
    }
    const sortedCats = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1])

    // Specific category asked?
    for (const [catName, sum] of sortedCats) {
      if (lower.includes(catName.toLowerCase().split(' ')[0])) {
        return {
          mode: 'advice',
          reply: `Bulan ini pengeluaran untuk **${catName}** tercatat sebesar **${formatRupiah(sum)}**. Total pengeluaran bulan ini secara keseluruhan adalah ${formatRupiah(totalOut)}.`,
          drafts: [],
        }
      }
    }

    if (lower.includes('boros') || lower.includes('saran')) {
      const top = sortedCats[0]
      const topText = top
        ? `Pos terbesar bulan ini ada di **${top[0]}** (${formatRupiah(top[1])}).`
        : 'Belum ada pengeluaran tercatat bulan ini.'
      return {
        mode: 'advice',
        reply: `${topText} Total pengeluaran bulan ini ${formatRupiah(totalOut)} dari pemasukan ${formatRupiah(totalIn)}. Saran cepat: pantau batas kategori di menu Budget agar sisa harian tetap aman.`,
        drafts: [],
      }
    }

    return {
      mode: 'advice',
      reply: `Ringkasan bulan ini: Pemasukan **${formatRupiah(totalIn)}**, Pengeluaran **${formatRupiah(totalOut)}**, selisih **${formatRupiah(totalIn - totalOut)}**. Mau catat transaksi baru? Tinggal ketik misalnya *"makan siang 25rb gopay"*.`,
      drafts: [],
    }
  }

  // 2. Multi-transaction split (by comma, "terus", "lalu", newline)
  const dateISO = detectDate(trimmed)
  const rawSegments = trimmed
    .split(/(?:,|\n|\bterus\b|\blalu\b|\bsama\b)/i)
    .map((s) => s.trim())
    .filter(Boolean)

  // Re-merge segments that have no nominal with adjacent segments if needed
  const segments = rawSegments.length > 1 ? rawSegments : [trimmed]
  const drafts: DraftTransaction[] = []

  for (const seg of segments) {
    const nominal = parseNominal(seg)
    if (!nominal) continue

    const segLower = seg.toLowerCase()
    const isTransfer = /\b(transfer|tf|setor|pindah|tarik tunai)\b/i.test(segLower)
    const isIncome =
      !isTransfer &&
      /\b(gaji|gajian|masuk|dapat|terima|bonus|freelance|profit|dividen|thr|dikasih|pemasukan)\b/i.test(
        segLower
      )

    if (isTransfer) {
      const { from, to } = findTransferWallets(seg, wallets)
      const sourceWallet = from || defaultWallet
      const targetWallet =
        to || wallets.find((w) => w.id !== sourceWallet?.id && w.tipe !== 'kartu_kredit') || defaultWallet

      drafts.push({
        id: generateId(),
        tipe: 'transfer',
        nominal,
        judul: `Transfer ke ${targetWallet?.nama || 'Dompet'}`,
        kategori_nama: 'Transfer',
        category_id: null,
        dompet_nama: sourceWallet?.nama || 'Tunai',
        wallet_id: sourceWallet?.id,
        dompet_tujuan_nama: targetWallet?.nama || 'Bank',
        wallet_tujuan_id: targetWallet?.id,
        tanggal: dateISO,
        catatan: seg,
        perlu_cek_dompet: !from || !to,
        perlu_cek_kategori: false,
      })
      continue
    }

    const tipe: 'masuk' | 'keluar' = isIncome ? 'masuk' : 'keluar'
    const detectedWallet = findWalletByText(seg, wallets)
    const chosenWallet = detectedWallet || defaultWallet
    const { category, guessed } = guessCategory(seg, tipe, categories)
    const judul = cleanTitle(seg, wallets)

    drafts.push({
      id: generateId(),
      tipe,
      nominal,
      judul: judul === 'Transaksi' && category ? category.nama : judul,
      kategori_nama: category?.nama || (tipe === 'masuk' ? 'Pemasukan Lainnya' : 'Lainnya'),
      category_id: category?.id || null,
      dompet_nama: chosenWallet?.nama || 'Tunai',
      wallet_id: chosenWallet?.id,
      dompet_tujuan_nama: null,
      wallet_tujuan_id: null,
      tanggal: dateISO,
      catatan: seg,
      perlu_cek_dompet: !detectedWallet,
      perlu_cek_kategori: guessed,
    })
  }

  if (drafts.length === 0) {
    return {
      mode: 'question',
      reply:
        'Nominalnya belum terbaca jelas nih. Coba sertakan angkanya ya, misalnya: *"kopi 18rb pakai gopay"* atau *"gajian 5jt masuk bca"*.',
      drafts: [],
    }
  }

  const reply =
    drafts.length === 1
      ? 'Sip, ini catatan yang saya tangkap. Cek dulu lalu klik **Simpan** ya!'
      : `Keren! Saya menangkap **${drafts.length} transaksi** sekaligus. Cek dulu masing-masing lalu klik **Simpan Semua** ya!`

  return { mode: 'draft', reply, drafts }
}
