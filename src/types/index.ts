export type WalletType = 'bank' | 'ewallet' | 'tunai' | 'kartu_kredit'
export type TransactionType = 'masuk' | 'keluar' | 'transfer'
export type CategoryGroup = 'kebutuhan' | 'keinginan' | 'tabungan' | 'pemasukan'
export type TextSizeOption = 'kecil' | 'normal' | 'besar'
export type ReportRangeOption = 'mingguan' | 'bulanan' | 'tahunan'

export interface AIAlias {
  id: string
  singkatan: string
  arti: string
}

export interface NotificationPrefs {
  pengingatHarian: boolean
  jamPengingat: string // HH:MM
  pengingatUtang: boolean
  pengingatAutomasi: boolean
}

export interface UserProfile {
  id: string
  email: string
  nama: string
  awal_periode: number // 1-28
  dompet_default_id: string | null
  persen_kebutuhan: number
  persen_keinginan: number
  persen_tabungan: number
  ukuran_teks: TextSizeOption
  onboarding_selesai: boolean
  ai_aliases?: AIAlias[]
}

export interface Wallet {
  id: string
  nama: string
  tipe: WalletType
  parent_id?: string | null
  saldo_awal: number
  limit_kredit?: number
  ikon: string
  warna: string
}

export interface Category {
  id: string
  nama: string
  ikon: string
  tipe: 'masuk' | 'keluar'
  kelompok: CategoryGroup
}

export interface Transaction {
  id: string
  tanggal: string // YYYY-MM-DD
  tipe: TransactionType
  nominal: number
  wallet_id: string
  wallet_tujuan_id?: string | null
  category_id?: string | null
  judul: string
  catatan: string
  sumber: 'ai' | 'manual' | 'automasi'
  goal_id?: string | null
  deleted_at?: string | null
  created_at: string
}

export interface BudgetItem {
  id: string
  periode: string // YYYY-MM
  category_id: string
  batas: number
}

export interface Goal {
  id: string
  nama: string
  ikon: string
  target: number
  terkumpul: number
  tanggal_target: string // YYYY-MM-DD
}

export type AssetKind =
  | 'aset_tetap'
  | 'reksadana'
  | 'saham'
  | 'emas'
  | 'crypto'
  | 'deposito'
  | 'lainnya'

export interface AssetItem {
  id: string
  nama: string
  jenis: AssetKind
  nilai_modal: number
  nilai_kini: number
  likuid: boolean
  goal_id?: string | null
}

export interface DebtItem {
  id: string
  pihak: string
  arah: 'utang' | 'piutang'
  total: number
  sisa: number
  jatuh_tempo: string
  catatan: string
  lunas: boolean
}

export interface RecurringRule {
  id: string
  nama: string
  tipe: TransactionType
  nominal: number
  wallet_id: string
  wallet_tujuan_id?: string | null
  category_id?: string | null
  frekuensi: 'harian' | 'mingguan' | 'bulanan'
  tanggal_berikutnya: string
  aktif: boolean
}

export interface DraftTransaction {
  id: string
  tipe: TransactionType
  nominal: number
  judul: string
  kategori_nama: string
  category_id?: string | null
  dompet_nama: string
  wallet_id?: string
  dompet_tujuan_nama?: string | null
  wallet_tujuan_id?: string | null
  tanggal: string
  catatan: string
  perlu_cek_dompet: boolean
  perlu_cek_kategori: boolean
}

export interface BudgetPlanItem {
  category_id: string
  kategori_nama: string
  kelompok: Exclude<CategoryGroup, 'pemasukan'>
  batas: number
}

export interface BudgetPlanDraft {
  gaji: number
  persen_kebutuhan: number
  persen_keinginan: number
  persen_tabungan: number
  items: BudgetPlanItem[]
  ringkasan?: string
}

export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  isi: string
  drafts?: DraftTransaction[]
  budgetPlan?: BudgetPlanDraft
  status: 'info' | 'draf' | 'dikonfirmasi' | 'batal'
  provider?: 'groq' | 'cloudflare' | 'lokal'
  fallbackText?: string
  created_at: string
}
