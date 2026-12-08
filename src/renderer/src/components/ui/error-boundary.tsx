import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en'
    return {
      hasError: true,
      errorMessage:
        error.message ||
        (isEn
          ? 'An unexpected interface error occurred.'
          : 'Terjadi kesalahan yang tidak terduga pada antarmuka.')
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[LA Studio ErrorBoundary]', error, info.componentStack)
  }

  private handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en'
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--la-canvas)] p-6 text-[var(--la-ink)]">
        <div className="la-panel max-w-md rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-danger-soft)] text-[var(--la-danger)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-base font-semibold text-[var(--la-ink)]">
            {isEn ? 'Temporary Issue Occurred' : 'Terjadi Kendala Sementara'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
            {isEn
              ? 'Your local SQLite data remains safe. Reload the application to continue your work.'
              : 'Data lokalmu di SQLite tetap aman. Muat ulang aplikasi untuk melanjutkan pekerjaan.'}
          </p>
          {this.state.errorMessage && (
            <div className="mt-3 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-2.5 font-mono text-[11px] break-words text-[var(--la-ink-muted)]">
              {this.state.errorMessage}
            </div>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="la-btn-3d mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEn ? 'Reload LA Studio' : 'Muat Ulang LA Studio'}
          </button>
        </div>
      </div>
    )
  }
}
