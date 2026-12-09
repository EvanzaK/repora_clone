import { BudgetItem, Category, Transaction, UserProfile, Wallet } from '../types'
import { getCurrentPeriodYM, getPeriodProgress, getTodayISO, isDateInPeriod } from './format'

export type AntiBoncosSeverity = 'warn' | 'danger'

export interface AntiBoncosWarning {
  id: 'daily' | 'category' | 'wallet'
  severity: AntiBoncosSeverity
  title: string
  detail: string
  progressPct?: number
}

export interface EvaluateAntiBoncosInput {
  enabled: boolean
  tipe: 'masuk' | 'keluar' | 'transfer'
  nominal: number
  walletId?: string | null
  categoryId?: string | null
  wallets: Wallet[]
  walletBalances: Record<string, number>
  categories: Category[]
  budgets: BudgetItem[]
  transactions: Transaction[]
  profile: UserProfile
}

export function evaluateAntiBoncosWarnings(input: EvaluateAntiBoncosInput): AntiBoncosWarning[] {
  const {
    enabled,
    tipe,
    nominal,
    walletId,
    categoryId,
    wallets,
    walletBalances,
    categories,
    budgets,
    transactions,
    profile,
  } = input

  if (!enabled || tipe !== 'keluar' || nominal <= 0) return []

  const warnings: AntiBoncosWarning[] = []
  const todayISO = getTodayISO()
  const currentYM = getCurrentPeriodYM()
  const period = getPeriodProgress(profile.awal_periode)

  const periodOutTx = transactions.filter(
    (t) => !t.deleted_at && t.tipe === 'keluar' && isDateInPeriod(t.tanggal, period.startISO, period.endISO)
  )
  const periodInTotal = transactions
    .filter(
      (t) => !t.deleted_at && t.tipe === 'masuk' && isDateInPeriod(t.tanggal, period.startISO, period.endISO)
    )
    .reduce((s, t) => s + t.nominal, 0)

  const todayOutBefore = periodOutTx
    .filter((t) => t.tanggal === todayISO)
    .reduce((s, t) => s + t.nominal, 0)
  const totalOutBeforeToday = periodOutTx
    .filter((t) => t.tanggal !== todayISO)
    .reduce((s, t) => s + t.nominal, 0)

  const activePeriodBudgets = budgets.filter((b) => b.periode === currentYM)
  const totalMonthlyBudget = activePeriodBudgets.reduce((s, b) => s + b.batas, 0)

  // Lapis 1: Jatah Belanja Harian (Daily Burn Rate)
  let dailySafeLimit = 0
  if (totalMonthlyBudget > 0) {
    dailySafeLimit = Math.max(
      0,
      Math.round((totalMonthlyBudget - totalOutBeforeToday) / Math.max(1, period.remainingDays))
    )
  } else if (periodInTotal > 0) {
    const spendableShare = (profile.persen_kebutuhan + profile.persen_keinginan) / 100
    const spendablePool = Math.round(periodInTotal * (spendableShare > 0 ? spendableShare : 0.8))
    dailySafeLimit = Math.max(
      0,
      Math.round((spendablePool - totalOutBeforeToday) / Math.max(1, period.remainingDays))
    )
  }

  const nextTodayOut = todayOutBefore + nominal
  if (dailySafeLimit > 0 && nextTodayOut > dailySafeLimit) {
    const fmt = (v: number) => `Rp${new Intl.NumberFormat('id-ID').format(Math.round(Math.abs(v)))}`
    warnings.push({
      id: 'daily',
      severity: nextTodayOut > dailySafeLimit * 1.5 ? 'danger' : 'warn',
      title: 'Melebihi jatah harian',
      detail: `Pengeluaran hari ini jadi ${fmt(nextTodayOut)} (batas aman ${fmt(dailySafeLimit)}/hari).`,
    })
  }

  // Lapis 2: Batas Kategori Bulanan (>= 80% atau > 100%)
  if (categoryId) {
    const catBudget = activePeriodBudgets.find((b) => b.category_id === categoryId)
    if (catBudget && catBudget.batas > 0) {
      const cat = categories.find((c) => c.id === categoryId)
      const catSpentBefore = periodOutTx
        .filter((t) => t.category_id === categoryId)
        .reduce((s, t) => s + t.nominal, 0)
      const nextCatSpent = catSpentBefore + nominal
      const pct = Math.round((nextCatSpent / catBudget.batas) * 100)

      if (pct >= 80) {
        const over = nextCatSpent > catBudget.batas
        const fmt = (v: number) => `Rp${new Intl.NumberFormat('id-ID').format(Math.round(Math.abs(v)))}`
        const catName = cat?.nama || 'Kategori ini'
        warnings.push({
          id: 'category',
          severity: over ? 'danger' : 'warn',
          title: over ? `Anggaran ${catName} terlewati` : `Anggaran ${catName} hampir penuh`,
          detail: over
            ? `Melebihi batas ${fmt(nextCatSpent - catBudget.batas)} dari ${fmt(catBudget.batas)}.`
            : `Tersisa ${fmt(catBudget.batas - nextCatSpent)} lagi untuk bulan ini.`,
          progressPct: pct,
        })
      }
    }
  }

  // Lapis 3: Saldo Dompet Tidak Cukup / Akan Minus (non kartu kredit)
  if (walletId) {
    const wallet = wallets.find((w) => w.id === walletId)
    if (wallet && wallet.tipe !== 'kartu_kredit') {
      const currentBal = walletBalances[wallet.id] ?? Number(wallet.saldo_awal) ?? 0
      const nextBal = currentBal - nominal
      if (nextBal < 0) {
        const fmt = (v: number) => `Rp${new Intl.NumberFormat('id-ID').format(Math.round(Math.abs(v)))}`
        warnings.push({
          id: 'wallet',
          severity: 'danger',
          title: `Saldo ${wallet.nama} tidak cukup`,
          detail: `Saldo akan menjadi minus (-${fmt(nextBal)}) setelah transaksi ini disimpan.`,
        })
      }
    }
  }

  return warnings
}
