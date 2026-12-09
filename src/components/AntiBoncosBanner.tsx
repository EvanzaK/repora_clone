import React from 'react'
import { AlertTriangle, Clock } from 'lucide-react'
import { AntiBoncosWarning } from '../lib/antiBoncos'

interface AntiBoncosBannerProps {
  warnings: AntiBoncosWarning[]
}

export const AntiBoncosBanner: React.FC<AntiBoncosBannerProps> = ({ warnings }) => {
  if (warnings.length === 0) return null

  return (
    <div className="space-y-2" role="status" aria-live="polite">
      {warnings.map((w) => {
        const isDanger = w.severity === 'danger'
        const cardCls = isDanger
          ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
          : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'

        if (w.id === 'category' && typeof w.progressPct === 'number') {
          const barPct = Math.min(100, Math.max(0, w.progressPct))
          return (
            <div key={w.id} className={`rounded-[12px] border px-3 py-2.5 space-y-1.5 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="truncate">{w.title}</span>
                <span className="font-num shrink-0">{w.progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${isDanger ? 'bg-[#E11D48]' : 'bg-[#D97706]'}`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
              <div className="text-[11.5px] leading-snug">{w.detail}</div>
            </div>
          )
        }

        const Icon = w.id === 'daily' ? Clock : AlertTriangle
        return (
          <div
            key={w.id}
            className={`rounded-[12px] border px-3 py-2.5 flex items-start gap-2.5 ${cardCls}`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 mt-0.5 ${isDanger ? 'text-[#E11D48]' : 'text-[#D97706]'}`}
              aria-hidden="true"
            />
            <div className="text-[11.5px] leading-snug min-w-0">
              <div className="font-semibold">{w.title}</div>
              <div>{w.detail}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
