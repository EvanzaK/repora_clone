/**
 * Centralized system status bar (theme-color) & modal backdrop coordinator.
 * Keeps Android WebAPK and iOS Dynamic Island status bar seamlessly blended
 * both across screens and whenever any modal/bottom-sheet overlay opens.
 */

let baseColor = '#F8FAFC'
let overlayCount = 0
let savedBodyOverflow = ''

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const num = parseInt(full, 16)
  if (Number.isNaN(num)) return [248, 250, 252]
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function blendHexOver(baseHex: string, overlayHex: string, alpha: number): string {
  const [br, bg, bb] = parseHex(baseHex)
  const [or, og, ob] = parseHex(overlayHex)
  const r = Math.round(br * (1 - alpha) + or * alpha)
  const g = Math.round(bg * (1 - alpha) + og * alpha)
  const b = Math.round(bb * (1 - alpha) + ob * alpha)
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
  )
}

function applyThemeMeta(color: string) {
  if (typeof document === 'undefined') return
  const existing = Array.from(document.querySelectorAll('meta[name="theme-color"]'))
  if (existing.length === 1 && existing[0].getAttribute('content') === color) return
  // Insert the replacement meta before removing old ones so iOS WebKit always
  // observes a fresh theme-color insertion without a blank frame in between.
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = color
  document.head.appendChild(meta)
  existing.forEach((el) => el.remove())
}

function getEffectiveBarColor(): string {
  if (overlayCount <= 0) return baseColor
  let blended = blendHexOver(baseColor, '#0F172A', 0.45)
  for (let i = 1; i < overlayCount; i++) {
    blended = blendHexOver(blended, '#0F172A', 0.2)
  }
  return blended
}

function syncCurrentColor() {
  if (typeof document === 'undefined') return
  const effectiveBarColor = getEffectiveBarColor()
  applyThemeMeta(effectiveBarColor)
  // Sync html & body background too so iOS standalone PWA Dynamic Island
  // status bar blends seamlessly without a white top strip behind open modals.
  document.documentElement.style.backgroundColor = effectiveBarColor
  document.body.style.backgroundColor = effectiveBarColor
}

export function setBaseSystemBarColor(color: string) {
  baseColor = color
  syncCurrentColor()
}

/**
 * Registers an open modal/sheet overlay. Returns its 1-based stack depth
 * so stacked modals avoid double-darkening the backdrop.
 */
export function registerOverlay(): number {
  overlayCount += 1
  if (overlayCount === 1 && typeof document !== 'undefined') {
    savedBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  syncCurrentColor()
  return overlayCount
}

export function unregisterOverlay() {
  overlayCount = Math.max(0, overlayCount - 1)
  if (overlayCount === 0 && typeof document !== 'undefined') {
    document.body.style.overflow = savedBodyOverflow
  }
  syncCurrentColor()
}
