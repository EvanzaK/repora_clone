import React, { useId } from 'react'
import {
  Banknote,
  Briefcase,
  Building2,
  Car,
  Coffee,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Repeat,
  Shield,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react'
import { WalletType } from '../types'

interface LeafBadgeProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'obsidian' | 'vault'
  className?: string
}

export const CashlyLeafBadge: React.FC<LeafBadgeProps> = ({
  size = 'md',
  variant = 'obsidian',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '')
  const box =
    size === 'sm'
      ? 'w-8 h-8 rounded-[10px]'
      : size === 'lg'
        ? 'w-16 h-16 rounded-[18px]'
        : 'w-14 h-14 rounded-[16px]'
  const frame =
    variant === 'vault'
      ? 'ring-1 ring-[#34D399]/35'
      : ''

  return (
    <span
      className={`${box} ${frame} inline-flex items-center justify-center shrink-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <defs>
          <linearGradient id={`rpBg-${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#011719" />
            <stop offset="65%" stopColor="#012B2D" />
            <stop offset="100%" stopColor="#034840" />
          </linearGradient>
          <radialGradient id={`rpGlow-${uid}`} cx="0.78" cy="0.82" r="0.65">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#011719" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`rpEmerald-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <filter id={`rpShadow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="3.5" stdDeviation="3" floodColor="#000E0F" floodOpacity="0.7" />
          </filter>
        </defs>
        <rect width="120" height="120" fill={`url(#rpBg-${uid})`} />
        <rect width="120" height="120" fill={`url(#rpGlow-${uid})`} />
        <rect
          x="1.5"
          y="1.5"
          width="117"
          height="117"
          rx="26"
          fill="none"
          stroke="#34D399"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <path
          d="M52 65 C65 65 75 73 84.5 89.5"
          stroke={`url(#rpEmerald-${uid})`}
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M36 89.5 V50 C36 35.5 46.5 27.5 61.5 27.5 C75.8 27.5 85 35.2 85 46.5 C85 57.8 75.8 64.5 61.5 64.5 H49.5"
          stroke="#FFFFFF"
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#rpShadow-${uid})`}
        />
      </svg>
    </span>
  )
}

export const RuperaBrandBadge = CashlyLeafBadge

export const AuthCornerWaves: React.FC = () => (
  <>
    {/* Top-left silky 3-layer organic Bezier waves */}
    <svg
      aria-hidden="true"
      viewBox="0 0 260 250"
      fill="none"
      className="pointer-events-none select-none absolute top-0 left-0 w-[230px] sm:w-[270px] h-auto"
    >
      <defs>
        <linearGradient id="v2WaveTL1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A8E4D1" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#E4F6F0" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="v2WaveTL2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7CD2B8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#C8EFE3" stopOpacity="0.10" />
        </linearGradient>
        <linearGradient id="v2WaveTL3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5CC1A3" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#A8E4D1" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <path d="M 0 0 L 235 0 C 190 48, 175 112, 118 152 C 74 182, 34 198, 0 225 Z" fill="url(#v2WaveTL1)" />
      <path d="M 0 0 L 180 0 C 148 56, 108 82, 68 128 C 40 160, 16 168, 0 175 Z" fill="url(#v2WaveTL2)" />
      <path d="M 0 0 L 118 0 C 98 46, 62 90, 0 128 Z" fill="url(#v2WaveTL3)" />
    </svg>

    {/* Bottom-right silky 3-layer organic Bezier waves */}
    <svg
      aria-hidden="true"
      viewBox="0 0 320 220"
      fill="none"
      className="pointer-events-none select-none absolute bottom-0 right-0 w-[260px] sm:w-[320px] h-auto"
    >
      <defs>
        <linearGradient id="v2WaveBR1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C8EFE3" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7CD2B8" stopOpacity="0.46" />
        </linearGradient>
        <linearGradient id="v2WaveBR2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A8E4D1" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#58B99D" stopOpacity="0.54" />
        </linearGradient>
        <linearGradient id="v2WaveBR3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7CD2B8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#3DA488" stopOpacity="0.52" />
        </linearGradient>
      </defs>
      <path
        d="M 20 220 C 86 154, 152 140, 212 104 C 266 72, 294 34, 320 0 L 320 220 Z"
        fill="url(#v2WaveBR1)"
      />
      <path
        d="M 88 220 C 142 150, 200 116, 254 88 C 286 72, 304 54, 320 40 L 320 220 Z"
        fill="url(#v2WaveBR2)"
      />
      <path
        d="M 150 220 C 194 172, 236 142, 286 124 C 304 118, 314 112, 320 106 L 320 220 Z"
        fill="url(#v2WaveBR3)"
      />
    </svg>
  </>
)

export const HeroMountainWave: React.FC<{ className?: string }> = ({
  className = 'pointer-events-none select-none absolute bottom-0 right-0 w-[44%] h-[84%]',
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 210 110"
    preserveAspectRatio="none"
    className={className}
  >
    <defs>
      <linearGradient id="heroWaveFill" x1="0.5" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#013233" stopOpacity="0" />
      </linearGradient>
    </defs>
    <ellipse cx="168" cy="72" rx="64" ry="48" fill="#10B981" fillOpacity="0.14" />
    <path
      d="M 12 96 C 32 84, 46 74, 62 70 C 80 65, 92 52, 108 58 C 122 63, 132 42, 150 34 C 168 26, 186 18, 210 10 L 210 110 L 12 110 Z"
      fill="url(#heroWaveFill)"
    />
    <path
      d="M 12 96 C 32 84, 46 74, 62 70 C 80 65, 92 52, 108 58 C 122 63, 132 42, 150 34 C 168 26, 186 18, 210 10"
      fill="none"
      stroke="#10B981"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
)

export const CashlyBotMascot: React.FC<{ size?: number }> = ({ size = 104 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 112 112"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    {/* Soft mint halo */}
    <circle cx="56" cy="56" r="54" fill="#EAF5F1" />
    {/* Shoulders */}
    <path d="M 30 98 C 30 87, 40 83, 56 83 C 72 83, 82 87, 82 98 C 74 105, 65 108, 56 108 C 47 108, 38 105, 30 98 Z" fill="#BCE3D6" />
    {/* Neck */}
    <rect x="48" y="77" width="16" height="8" rx="4" fill="#6BBCA4" />
    {/* Antenna */}
    <rect x="54.2" y="18" width="3.6" height="12" rx="1.8" fill="#6BBCA4" />
    <circle cx="56" cy="15" r="5" fill="#6BBCA4" />
    {/* Ears */}
    <rect x="17" y="45" width="9" height="18" rx="4.5" fill="#6BBCA4" />
    <rect x="86" y="45" width="9" height="18" rx="4.5" fill="#6BBCA4" />
    {/* Rounded white head */}
    <rect
      x="23"
      y="30"
      width="66"
      height="48"
      rx="18"
      fill="#FFFFFF"
      stroke="#DDECE7"
      strokeWidth="1.5"
    />
    {/* Deep obsidian emerald visor */}
    <rect x="31" y="38" width="50" height="32" rx="12" fill="#023938" />
    {/* Friendly eyes */}
    <circle cx="44" cy="51" r="4.5" fill="#FFFFFF" />
    <circle cx="44" cy="51" r="2" fill="#023938" />
    <circle cx="68" cy="51" r="4.5" fill="#FFFFFF" />
    <circle cx="68" cy="51" r="2" fill="#023938" />
    {/* Happy smile */}
    <path
      d="M 51 60 Q 56 65 61 60"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
)

export const WalletBadgeIcon: React.FC<{
  tipe: WalletType
  nama?: string
  size?: 'sm' | 'md' | 'lg'
}> = ({ tipe, nama = '', size = 'md' }) => {
  const lower = nama.toLowerCase()
  const dim =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-11 h-11'
  const ico =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-[19px] h-[19px]'

  if (tipe === 'kartu_kredit') {
    return (
      <span
        className={`${dim} rounded-full bg-[#FEE2E2] text-[#EF4444] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <CreditCard className={ico} />
      </span>
    )
  }
  if (lower.includes('darurat') || lower.includes('tabung') || lower.includes('simpan')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#E8F7F2] text-[#055A4B] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Shield className={ico} />
      </span>
    )
  }
  if (tipe === 'tunai') {
    return (
      <span
        className={`${dim} rounded-full bg-[#DCFCE7] text-[#16A34A] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Banknote className={ico} />
      </span>
    )
  }
  if (tipe === 'ewallet') {
    return (
      <span
        className={`${dim} rounded-full bg-[#F3E8FF] text-[#7C3AED] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Wallet className={ico} />
      </span>
    )
  }
  return (
    <span
      className={`${dim} rounded-full bg-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Building2 className={ico} />
    </span>
  )
}

export const CategoryBadgeIcon: React.FC<{
  name?: string
  tipe?: 'masuk' | 'keluar' | 'transfer'
  size?: 'sm' | 'md'
}> = ({ name = '', tipe = 'keluar', size = 'md' }) => {
  const lower = name.toLowerCase()
  const dim = size === 'sm' ? 'w-9 h-9' : 'w-10 h-10'
  const ico = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]'

  if (tipe === 'transfer') {
    return (
      <span
        className={`${dim} rounded-full bg-[#E8F7F2] text-[#055A4B] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Repeat className={ico} />
      </span>
    )
  }
  if (tipe === 'masuk' || lower.includes('gaji') || lower.includes('bonus') || lower.includes('usaha')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#DCFCE7] text-[#16A34A] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Briefcase className={ico} />
      </span>
    )
  }
  if (lower.includes('kopi') || lower.includes('ngopi') || lower.includes('jajan') || lower.includes('minum')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#FFEDD5] text-[#EA580C] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Coffee className={ico} />
      </span>
    )
  }
  if (lower.includes('makan') || lower.includes('food') || lower.includes('kuliner')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#FFEDD5] text-[#EA580C] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Utensils className={ico} />
      </span>
    )
  }
  if (lower.includes('transp') || lower.includes('bensin') || lower.includes('gojek') || lower.includes('grab') || lower.includes('parkir')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Car className={ico} />
      </span>
    )
  }
  if (lower.includes('belanja') || lower.includes('shopee') || lower.includes('tokped') || lower.includes('baju')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#F3E8FF] text-[#7C3AED] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <ShoppingBag className={ico} />
      </span>
    )
  }
  if (lower.includes('tagihan') || lower.includes('listrik') || lower.includes('wifi') || lower.includes('internet') || lower.includes('pulsa')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#FEF3C7] text-[#D97706] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Zap className={ico} />
      </span>
    )
  }
  if (lower.includes('kos') || lower.includes('sewa') || lower.includes('rumah')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#E8F7F2] text-[#055A4B] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Home className={ico} />
      </span>
    )
  }
  if (lower.includes('sehat') || lower.includes('obat') || lower.includes('dokter')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#FEE2E2] text-[#EF4444] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <HeartPulse className={ico} />
      </span>
    )
  }
  if (lower.includes('hibur') || lower.includes('nonton') || lower.includes('game')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#FCE7F3] text-[#DB2777] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Film className={ico} />
      </span>
    )
  }
  if (lower.includes('didik') || lower.includes('kursus') || lower.includes('buku')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <GraduationCap className={ico} />
      </span>
    )
  }
  if (lower.includes('invest') || lower.includes('tabung') || lower.includes('darurat')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#E8F7F2] text-[#055A4B] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <TrendingUp className={ico} />
      </span>
    )
  }
  if (lower.includes('hadiah') || lower.includes('donasi') || lower.includes('amal')) {
    return (
      <span
        className={`${dim} rounded-full bg-[#FCE7F3] text-[#DB2777] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <Gift className={ico} />
      </span>
    )
  }
  return (
    <span
      className={`${dim} rounded-full bg-[#F1F5F9] text-[#475569] inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Tag className={ico} />
    </span>
  )
}
