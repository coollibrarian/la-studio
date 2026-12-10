'use client'

import { useEffect, useRef, useState } from 'react'

export function LoadingScreen() {
  const [visible, setVisible] = useState(true)
  const [exiting, setExiting] = useState(false)
  const [runId, setRunId] = useState(0)
  const wasHiddenRef = useRef(false)
  const timersRef = useRef<number[]>([])

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }

  const playLoader = (durationMs: number) => {
    clearTimers()
    setVisible(true)
    setExiting(false)
    setRunId((n) => n + 1)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const holdTime = reduced ? 120 : durationMs
    const exitDuration = reduced ? 120 : 380

    const t1 = window.setTimeout(() => {
      setExiting(true)
      const t2 = window.setTimeout(() => {
        setVisible(false)
        setExiting(false)
      }, exitDuration)
      timersRef.current.push(t2)
    }, holdTime)

    timersRef.current.push(t1)
  }

  useEffect(() => {
    playLoader(780)

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true
      } else if (document.visibilityState === 'visible' && wasHiddenRef.current) {
        wasHiddenRef.current = false
        playLoader(540)
      }
    }

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        playLoader(540)
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pageshow', handlePageShow)

    return () => {
      clearTimers()
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pageshow', handlePageShow)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!visible) return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat LA Studio"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center transition-all duration-400"
      style={{
        backgroundColor: 'var(--la-canvas)',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.02)' : 'scale(1)',
        pointerEvents: exiting ? 'none' : 'auto'
      }}
    >
      <div key={runId} className="flex flex-col items-center">
        <div
          className="la-loader-emblem flex h-16 w-16 items-center justify-center rounded-2xl border p-2.5"
          style={{
            borderColor: 'var(--la-border-gold-strong)',
            backgroundColor: 'var(--la-surface)',
            boxShadow: 'var(--la-shadow-card)'
          }}
        >
          <img
            src="/logo.png"
            alt="LA Studio"
            width={44}
            height={44}
            className="h-11 w-11 rounded-lg object-contain"
          />
        </div>

        <div
          className="mt-5 font-display text-2xl tracking-[-0.015em]"
          style={{ color: 'var(--la-ink)' }}
        >
          LA Studio
        </div>

        <div
          className="mt-4 h-[2px] w-36 overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--la-border-strong)' }}
        >
          <div
            className="la-loader-bar h-full rounded-full"
            style={{ backgroundColor: 'var(--la-accent)' }}
          />
        </div>
      </div>
    </div>
  )
}
