import { BudgetPlanDraft, BudgetPlanItem, Category, CategoryGroup } from '../types'

export interface SalaryPreset {
  id: string
  label: string
  subtitle: string
  kebutuhan: number
  keinginan: number
  tabungan: number
}

export const SALARY_PRESETS: SalaryPreset[] = [
  {
    id: 'balanced',
    label: '50 / 30 / 20',
    subtitle: 'Seimbang (Default)',
    kebutuhan: 50,
    keinginan: 30,
    tabungan: 20,
  },
  {
    id: 'family',
    label: '60 / 20 / 20',
    subtitle: 'Rumah Tangga',
    kebutuhan: 60,
    keinginan: 20,
    tabungan: 20,
  },
  {
    id: 'saver',
    label: '40 / 20 / 40',
    subtitle: 'Fokus Nabung',
    kebutuhan: 40,
    keinginan: 20,
    tabungan: 40,
  },
  {
    id: 'tight',
    label: '70 / 20 / 10',
    subtitle: 'Prioritas Wajib',
    kebutuhan: 70,
    keinginan: 20,
    tabungan: 10,
  },
]

const CATEGORY_WEIGHT_HINTS: Array<{ match: RegExp; weight: number }> = [
  { match: /sewa|kos|kontrak|cicilan|rumah/i, weight: 2.6 },
  { match: /bahan makanan|sembako|pasar/i, weight: 2.2 },
  { match: /makan|minum/i, weight: 2.0 },
  { match: /transport|bensin/i, weight: 1.3 },
  { match: /listrik|air|tagihan/i, weight: 1.1 },
  { match: /wifi|kuota|internet/i, weight: 0.9 },
  { match: /sehat|kesehatan|obat/i, weight: 0.9 },
  { match: /belanja/i, weight: 1.8 },
  { match: /kopi|jajan/i, weight: 1.3 },
  { match: /hibur/i, weight: 1.1 },
  { match: /lain/i, weight: 0.8 },
  { match: /tabung|darurat/i, weight: 1.4 },
  { match: /invest/i, weight: 1.0 },
]

function getCategoryWeight(name: string): number {
  for (const h of CATEGORY_WEIGHT_HINTS) {
    if (h.match.test(name)) return h.weight
  }
  return 1.0
}

function roundTo10k(n: number): number {
  if (n <= 0) return 0
  if (n < 50_000) return Math.round(n / 5_000) * 5_000
  return Math.round(n / 10_000) * 10_000
}

export function buildCategoryBudgetAllocation(
  gaji: number,
  persenKebutuhan: number,
  persenKeinginan: number,
  persenTabungan: number,
  categories: Category[]
): BudgetPlanDraft {
  const safeGaji = Math.max(0, Math.round(Number(gaji) || 0))
  const groupPools: Record<Exclude<CategoryGroup, 'pemasukan'>, number> = {
    kebutuhan: Math.round((safeGaji * persenKebutuhan) / 100),
    keinginan: Math.round((safeGaji * persenKeinginan) / 100),
    tabungan: Math.round((safeGaji * persenTabungan) / 100),
  }

  const items: BudgetPlanItem[] = []
  const groups: Array<Exclude<CategoryGroup, 'pemasukan'>> = ['kebutuhan', 'keinginan', 'tabungan']

  for (const grp of groups) {
    const cats = categories.filter((c) => c.tipe === 'keluar' && c.kelompok === grp)
    const pool = groupPools[grp]
    if (cats.length === 0 || pool <= 0) continue

    const weights = cats.map((c) => getCategoryWeight(c.nama))
    const totalWeight = weights.reduce((s, w) => s + w, 0) || cats.length

    let allocated = 0
    cats.forEach((c, idx) => {
      let batas: number
      if (idx === cats.length - 1) {
        batas = Math.max(0, pool - allocated)
      } else {
        batas = roundTo10k((pool * weights[idx]) / totalWeight)
        allocated += batas
      }
      items.push({
        category_id: c.id,
        kategori_nama: c.nama,
        kelompok: grp,
        batas,
      })
    })
  }

  return {
    gaji: safeGaji,
    persen_kebutuhan: persenKebutuhan,
    persen_keinginan: persenKeinginan,
    persen_tabungan: persenTabungan,
    items,
  }
}
