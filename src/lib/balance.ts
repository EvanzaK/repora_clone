import { Transaction, TransactionType, Wallet } from '../types'

/**
 * Normalizes any transaction nominal to a safe non-negative integer.
 * Prevents string concatenation ("0" + "300000") and accidental sign inversion
 * (subtracting a negative number would otherwise increase balance).
 */
export function normalizeNominal(raw: unknown): number {
  const num = Number(raw)
  if (!Number.isFinite(num)) return 0
  return Math.abs(Math.round(num))
}

/**
 * Normalizes wallet initial balance (can be negative for credit cards or deficit adjustments).
 */
export function normalizeSignedAmount(raw: unknown): number {
  const num = Number(raw)
  if (!Number.isFinite(num)) return 0
  return Math.round(num)
}

/**
 * Strictly normalizes transaction type from AI/imports/forms to 'masuk' | 'keluar' | 'transfer'.
 */
export function normalizeTxType(raw: unknown): TransactionType {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
  if (s === 'masuk' || s === 'pemasukan' || s === 'income' || s === 'credit') {
    return 'masuk'
  }
  if (s === 'transfer' || s === 'pindah' || s === 'mutasi') {
    return 'transfer'
  }
  return 'keluar'
}

/**
 * Computes exact per-wallet balance:
 *   balance(w) = saldo_awal(w) + sum(masuk) - sum(keluar) - sum(transfer_out) + sum(transfer_in)
 * Only active (non-deleted) transactions are counted.
 */
export function computeWalletBalances(
  wallets: Wallet[],
  transactions: Transaction[]
): Record<string, number> {
  const map: Record<string, number> = {}
  for (const w of wallets) {
    map[w.id] = normalizeSignedAmount(w.saldo_awal)
  }

  for (const tx of transactions) {
    if (tx.deleted_at) continue
    const nom = normalizeNominal(tx.nominal)
    if (nom <= 0) continue

    const tipe = normalizeTxType(tx.tipe)
    if (tipe === 'masuk') {
      if (map[tx.wallet_id] !== undefined) {
        map[tx.wallet_id] += nom
      }
    } else if (tipe === 'keluar') {
      if (map[tx.wallet_id] !== undefined) {
        map[tx.wallet_id] -= nom
      }
    } else if (tipe === 'transfer') {
      if (map[tx.wallet_id] !== undefined) {
        map[tx.wallet_id] -= nom
      }
      if (tx.wallet_tujuan_id && map[tx.wallet_tujuan_id] !== undefined) {
        map[tx.wallet_tujuan_id] += nom
      }
    }
  }

  return map
}

/**
 * Computes total liquid balance across all non-credit-card wallets.
 */
export function computeTotalLiquidBalance(
  wallets: Wallet[],
  walletBalances: Record<string, number>
): number {
  let total = 0
  for (const w of wallets) {
    if (w.tipe === 'kartu_kredit') continue
    total += normalizeSignedAmount(walletBalances[w.id] ?? w.saldo_awal)
  }
  return total
}
