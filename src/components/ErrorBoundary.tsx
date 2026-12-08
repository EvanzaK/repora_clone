import React from 'react'
import { CashlyLeafBadge } from './BrandMark'

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Rupera runtime error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-cashly-bg flex items-center justify-center px-4">
          <section className="w-full max-w-md bg-white rounded-2xl p-6 border border-cashly-border text-center space-y-4">
            <CashlyLeafBadge size="md" className="mx-auto" />
            <div className="space-y-1">
              <h1 className="font-heading text-lg font-bold text-cashly-ink">Terjadi Kendala Tampilan</h1>
              <p className="text-xs text-cashly-muted leading-relaxed">
                Maaf, halaman mengalami gangguan sementara. Data keuanganmu tetap aman tersimpan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-[14px] emerald-cta text-white font-heading font-semibold text-sm transition-all"
            >
              Muat Ulang Rupera
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
