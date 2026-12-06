import { useRef, useState, type ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface TiltSurfaceProps {
  children: ReactNode
  className?: string
  maxTiltDeg?: number
}

export function TiltSurface({
  children,
  className,
  maxTiltDeg = 4
}: TiltSurfaceProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg)')
  const [glarePos, setGlarePos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 50,
    y: 50,
    visible: false
  })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>): void => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height

    const rotateY = (px - 0.5) * maxTiltDeg * 2
    const rotateX = (0.5 - py) * maxTiltDeg * 2

    setTransform(
      `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -2px, 0)`
    )
    setGlarePos({ x: px * 100, y: py * 100, visible: true })
  }

  const handleMouseLeave = (): void => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)')
    setGlarePos((prev) => ({ ...prev, visible: false }))
  }

  const handleMouseDown = (): void => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0, 1px, 0) scale(0.99)')
  }

  const handleMouseUp = (): void => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0, -1px, 0)')
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      style={{ transform }}
      className={cn(
        'relative transition-transform duration-150 ease-out will-change-transform',
        className
      )}
    >
      {children}
      <div
        aria-hidden="true"
        style={{
          opacity: glarePos.visible ? 1 : 0,
          background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.22), transparent 62%)`
        }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
      />
    </div>
  )
}
