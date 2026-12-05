import React from 'react'
import { formatRupiah } from '../lib/format'
import { useCashly } from '../context/CashlyContext'

export type PrivacyAmountSize = 'hero' | 'lg' | 'md' | 'sm'

interface PrivacyAmountProps {
  amount: number
  hidden: boolean
  showSign?: boolean
  size?: PrivacyAmountSize
  className?: string
}

const SIZE_STYLES: Record<PrivacyAmountSize, { gap: string; dot: string; height: string }> = {
  hero: { gap: 'gap-3', dot: 'w-[11px] h-[11px]', height: 'h-[36px]' },
  lg: { gap: 'gap-2', dot: 'w-[8px] h-[8px]', height: 'h-[28px]' },
  md: { gap: 'gap-1.5', dot: 'w-[6px] h-[6px]', height: 'h-[20px]' },
  sm: { gap: 'gap-1', dot: 'w-[5px] h-[5px]', height: 'h-[16px]' },
}

export const PrivacyAmount: React.FC<PrivacyAmountProps> = ({
  amount,
  hidden,
  showSign = false,
  size = 'md',
  className = '',
}) => {
  const { privacyWaveActive } = useCashly()

  if (!hidden) {
    return <span className={className}>{formatRupiah(amount, false, showSign)}</span>
  }

  const s = SIZE_STYLES[size]

  return (
    <span
      className={`inline-flex items-center align-middle ${s.gap} ${s.height} ${className}`}
      role="img"
      aria-label="Nominal disembunyikan"
    >
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`${
            privacyWaveActive ? `privacy-dot privacy-dot-${idx}` : 'privacy-dot-static'
          } ${s.dot} rounded-full bg-current inline-block`}
        />
      ))}
    </span>
  )
}
