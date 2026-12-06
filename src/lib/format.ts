export function formatRupiah(amount: number, hidden = false, showSign = false): string {
  if (hidden) return '• • • • • •'
  const abs = Math.abs(Math.round(amount))
  const formatted = new Intl.NumberFormat('id-ID').format(abs)
  if (amount < 0) return `-Rp${formatted}`
  if (showSign && amount > 0) return `+Rp${formatted}`
  return `Rp${formatted}`
}

export function formatRupiahInput(raw: string | number, allowNegative = false): string {
  const str = String(raw ?? '').trim()
  if (!str) return ''
  const isNeg = allowNegative && str.startsWith('-')
  const digits = str.replace(/\D/g, '')
  if (!digits) return isNeg ? '-' : ''
  const formatted = new Intl.NumberFormat('id-ID').format(Number(digits))
  return isNeg ? `-${formatted}` : formatted
}

export function parseRupiahInput(formatted: string, allowNegative = false): number {
  const str = String(formatted ?? '').trim()
  if (!str) return 0
  const isNeg = allowNegative && str.startsWith('-')
  const digits = str.replace(/\D/g, '')
  if (!digits) return 0
  const num = parseInt(digits, 10) || 0
  return isNeg ? -num : num
}

export function formatCompactRupiah(amount: number, hidden = false): string {
  if (hidden) return '•••'
  const sign = amount < 0 ? '-' : amount > 0 ? '+' : ''
  const abs = Math.abs(amount)
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}JT`
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}RB`
  }
  return `${sign}${abs}`
}

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getCurrentPeriodYM(): string {
  return getTodayISO().slice(0, 7)
}

export function offsetDaysISO(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']
const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export function formatDateHeading(isoDate: string): string {
  const today = getTodayISO()
  const yesterday = offsetDaysISO(-1)
  if (isoDate === today) return 'HARI INI'
  if (isoDate === yesterday) return 'KEMARIN'
  const [y, m, d] = isoDate.split('-').map(Number)
  return `${d} ${MONTHS_SHORT[(m || 1) - 1]} ${y}`
}

const MONTHS_SHORT_TITLE = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

export function formatDateShortLabel(isoDate: string): string {
  const today = getTodayISO()
  const yesterday = offsetDaysISO(-1)
  if (isoDate === today) return 'Hari ini'
  if (isoDate === yesterday) return 'Kemarin'
  const [y, m, d] = isoDate.split('-').map(Number)
  const currentYear = new Date().getFullYear()
  const mon = MONTHS_SHORT_TITLE[(m || 1) - 1] || ''
  return y === currentYear ? `${d} ${mon}` : `${d} ${mon} ${y}`
}

export function formatDateReadable(isoDate: string): string {
  if (!isoDate) return '-'
  const [y, m, d] = isoDate.split('-').map(Number)
  return `${d} ${MONTHS_LONG[(m || 1) - 1]} ${y}`
}

export function formatMonthYearUpper(year: number, monthIndex: number): string {
  return `${MONTHS_LONG[monthIndex].toUpperCase()} ${year}`
}

export function getGreeting(): { text: string; emoji: string } {
  const hour = new Date().getHours()
  if (hour < 11) return { text: 'Selamat pagi', emoji: '☀️' }
  if (hour < 15) return { text: 'Selamat siang', emoji: '🌤️' }
  if (hour < 18) return { text: 'Selamat sore', emoji: '🌅' }
  return { text: 'Selamat malam', emoji: '🌙' }
}

function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getPeriodProgress(startDay: number): {
  dayIndex: number
  totalDays: number
  remainingDays: number
  startISO: string
  endISO: string
  label: string
} {
  const safeStart = Math.min(28, Math.max(1, Math.round(startDay || 1)))
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const todayDate = now.getDate()

  let periodStart: Date
  let periodEnd: Date

  if (todayDate >= safeStart) {
    periodStart = new Date(year, month, safeStart)
    periodEnd = new Date(year, month + 1, safeStart)
  } else {
    periodStart = new Date(year, month - 1, safeStart)
    periodEnd = new Date(year, month, safeStart)
  }

  const periodLastInclusive = new Date(
    periodEnd.getFullYear(),
    periodEnd.getMonth(),
    periodEnd.getDate() - 1
  )
  const startISO = toISODate(periodStart)
  const endISO = toISODate(periodLastInclusive)
  const label =
    safeStart === 1
      ? `${MONTHS_LONG[periodStart.getMonth()]} ${periodStart.getFullYear()}`
      : `${periodStart.getDate()} ${MONTHS_SHORT[periodStart.getMonth()]} - ${periodLastInclusive.getDate()} ${MONTHS_SHORT[periodLastInclusive.getMonth()]}`

  const msPerDay = 86_400_000
  const totalDays = Math.max(1, Math.round((periodEnd.getTime() - periodStart.getTime()) / msPerDay))
  const todayStart = new Date(year, month, todayDate)
  const dayIndex = Math.min(
    totalDays,
    Math.max(1, Math.round((todayStart.getTime() - periodStart.getTime()) / msPerDay) + 1)
  )
  const remainingDays = Math.max(1, totalDays - dayIndex + 1)

  return { dayIndex, totalDays, remainingDays, startISO, endISO, label }
}

export function isDateInPeriod(isoDate: string, startISO: string, endISO: string): boolean {
  return isoDate >= startISO && isoDate <= endISO
}
