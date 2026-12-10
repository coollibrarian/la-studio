'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

interface Tilt3DProps {
  children: ReactNode
  className?: string
  maxTilt?: number
  perspective?: number
}

export function Tilt3D({
  children,
  className = '',
  maxTilt = 6,
  perspective = 1150
}: Tilt3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [transform, setTransform] = useState(
    `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0px)`
  )
  const [shadowOffset, setShadowOffset] = useState({ x: 0, y: 24 })
  const [isHovering, setIsHovering] = useState(false)
  const [disabled, setDisabled] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches
    if (reduced || coarse) {
      setDisabled(true)
    }
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height

    const rotateY = (px - 0.5) * (maxTilt * 2)
    const rotateX = (0.5 - py) * (maxTilt * 2)

    setTransform(
      `perspective(${perspective}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0px, -4px, 10px)`
    )
    setShadowOffset({
      x: Math.round((0.5 - px) * 28),
      y: Math.round((0.5 - py) * 24 + 28)
    })
  }

  const handleMouseEnter = () => {
    if (disabled) return
    setIsHovering(true)
  }

  const handleMouseLeave = () => {
    if (disabled) return
    setIsHovering(false)
    setTransform(
      `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0px)`
    )
    setShadowOffset({ x: 0, y: 24 })
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative will-change-transform ${className}`}
      style={{
        transform: disabled ? undefined : transform,
        transformStyle: disabled ? undefined : 'preserve-3d',
        filter:
          !disabled && isHovering
            ? `drop-shadow(${shadowOffset.x}px ${shadowOffset.y}px 28px rgba(0, 0, 0, 0.34))`
            : undefined,
        transition: isHovering
          ? 'transform 115ms cubic-bezier(0.22, 1, 0.36, 1), filter 160ms ease'
          : 'transform 540ms cubic-bezier(0.16, 1, 0.3, 1), filter 420ms ease'
      }}
    >
      {children}
    </div>
  )
}

interface Reveal3DProps {
  children: ReactNode
  className?: string
  delayMs?: number
}

export function Reveal3D({ children, className = '', delayMs = 0 }: Reveal3DProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? 'perspective(1100px) rotateX(0deg) translate3d(0px, 0px, 0px) scale(1)'
          : 'perspective(1100px) rotateX(9deg) translate3d(0px, 28px, -24px) scale(0.985)',
        transformOrigin: '50% 0%',
        transition: `opacity 660ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 760ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`
      }}
    >
      {children}
    </div>
  )
}
