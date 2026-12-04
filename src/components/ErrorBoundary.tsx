import React from 'react'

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
    console.error('Cashly runtime error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-cashly-bg flex items-center justify-center px-4">
          <section className="w-full max-w-md bg-white rounded-2xl p-6 border border-cashly-border text-center space-y-4">
            <div
              className="w-12 h-12 rounded-xl bg-primary-900 text-white font-bold text-xl flex items-center justify-center mx-auto"
              aria-hidden="true"
            >
              C
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-primary-900">Terjadi Kendala Tampilan</h1>
              <p className="text-xs text-cashly-muted leading-relaxed">
                Maaf, halaman mengalami gangguan sementara. Data keuanganmu tetap aman tersimpan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm transition-colors"
            >
              Muat Ulang Cashly
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
