import { useEffect, useRef, useState } from 'react'
import { Copy, GripHorizontal, Maximize2, Minimize2, Minus, Square, X } from 'lucide-react'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'

export function WindowEdgeControls(): React.JSX.Element {
  const { tr } = useLang()
  const [visible, setVisible] = useState(false)
  const [hoveringBar, setHoveringBar] = useState(false)
  const [winState, setWinState] = useState<{ isMaximized: boolean; isFullScreen: boolean }>({
    isMaximized: true,
    isFullScreen: false
  })
  const hideTimerRef = useRef<number | null>(null)

  useEffect(() => {
    void window.laStudio.windowControls.getState().then(setWinState)
    const unsub = window.laStudio.windowControls.onStateChanged(setWinState)
    return () => unsub()
  }, [])

  useEffect(() => {
    const clearHideTimer = (): void => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current)
        hideTimerRef.current = null
      }
    }

    const handleMouseMove = (e: MouseEvent): void => {
      if (e.clientY <= 8) {
        clearHideTimer()
        setVisible(true)
      } else if (!hoveringBar && e.clientY > 64) {
        if (hideTimerRef.current === null) {
          hideTimerRef.current = window.setTimeout(() => {
            setVisible(false)
            hideTimerRef.current = null
          }, 350)
        }
      }
    }

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'F11') {
        e.preventDefault()
        void window.laStudio.windowControls.toggleFullscreen().then(setWinState)
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      clearHideTimer()
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [hoveringBar])

  const handleMouseEnterBar = (): void => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    setHoveringBar(true)
    setVisible(true)
  }

  const handleMouseLeaveBar = (): void => {
    setHoveringBar(false)
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false)
      hideTimerRef.current = null
    }, 420)
  }

  const isExpanded = winState.isMaximized || winState.isFullScreen

  return (
    <>
      {/* Invisible top-edge trigger strip */}
      <div
        onMouseEnter={handleMouseEnterBar}
        className="fixed top-0 right-0 left-0 z-[90] h-2 bg-transparent"
      />

      {/* Auto-reveal floating window control popup */}
      <div
        onMouseEnter={handleMouseEnterBar}
        onMouseLeave={handleMouseLeaveBar}
        className={cn(
          'fixed top-2 right-4 z-[100] flex items-center gap-1 rounded-xl border border-[var(--la-border-strong)] bg-[var(--la-surface)]/95 px-2 py-1.5 shadow-xl backdrop-blur-md transition-all duration-200 ease-out',
          visible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-4 opacity-0'
        )}
      >
        {/* Drag handle (useful when window is restored / unmaximized) */}
        <div
          title={tr('Tarik untuk memindahkan jendela', 'Drag to move window')}
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
          className="flex cursor-grab items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--la-ink-muted)] select-none active:cursor-grabbing"
        >
          <GripHorizontal className="h-3.5 w-3.5" />
          <span className="font-semibold text-[var(--la-ink-secondary)]">LA Studio</span>
        </div>

        <div className="mx-0.5 h-4 w-px bg-[var(--la-border)]" />

        {/* Minimize */}
        <button
          type="button"
          onClick={() => void window.laStudio.windowControls.minimize()}
          title={tr('Perkecil (Minimize)', 'Minimize')}
          aria-label={tr('Perkecil', 'Minimize')}
          className="rounded-lg p-1.5 text-[var(--la-ink-secondary)] transition-colors hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        {/* Restore / Maximize */}
        <button
          type="button"
          onClick={() => void window.laStudio.windowControls.toggleMaximize().then(setWinState)}
          title={
            isExpanded
              ? tr('Kembalikan Ukuran Jendela', 'Restore Window Size')
              : tr('Maksimalkan Jendela', 'Maximize Window')
          }
          aria-label={isExpanded ? tr('Kembalikan ukuran', 'Restore size') : tr('Maksimalkan', 'Maximize')}
          className="rounded-lg p-1.5 text-[var(--la-ink-secondary)] transition-colors hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
        >
          {isExpanded ? <Copy className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
        </button>

        {/* True Fullscreen toggle (F11) */}
        <button
          type="button"
          onClick={() => void window.laStudio.windowControls.toggleFullscreen().then(setWinState)}
          title={
            winState.isFullScreen
              ? tr('Keluar Layar Penuh (F11)', 'Exit Fullscreen (F11)')
              : tr('Layar Penuh Total (F11)', 'True Fullscreen (F11)')
          }
          aria-label={tr('Layar penuh', 'Fullscreen')}
          className="rounded-lg p-1.5 text-[var(--la-ink-secondary)] transition-colors hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
        >
          {winState.isFullScreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Close */}
        <button
          type="button"
          onClick={() => void window.laStudio.windowControls.close()}
          title={tr('Tutup Aplikasi', 'Close Application')}
          aria-label={tr('Tutup', 'Close')}
          className="rounded-lg p-1.5 text-[var(--la-ink-secondary)] transition-colors hover:bg-rose-500 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  )
}
