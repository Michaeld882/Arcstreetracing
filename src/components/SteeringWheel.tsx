import { useEffect, useRef } from 'react'
import { ArcMark } from './ui'

/** Wheel lock in degrees each way. */
const MAX_ANGLE = 120
/** Ignore touches this close to the hub, where the angle is too noisy to use. */
const HUB_RADIUS = 0.2

const wrap = (a: number) => {
  while (a > 180) a -= 360
  while (a < -180) a += 360
  return a
}

/** Wheel angle (degrees) to steering (-1..1). Gentle near centre, proportional beyond it. */
export function wheelToSteer(angle: number, sensitivity: number): number {
  const x = Math.max(-1, Math.min(1, angle / MAX_ANGLE))
  const s = Math.sign(x) * Math.pow(Math.abs(x), 1.2) * sensitivity
  return Math.max(-1, Math.min(1, s))
}

interface Props {
  setSteer: (v: number) => void
  sensitivity: number
  /** Idle wiggle that shows how the wheel works. Visual only: it never steers the car. */
  demo: boolean
  onTouch: () => void
}

/**
 * Racing-style steering wheel. Drag around its centre to rotate it. The wheel follows the finger
 * with a little smoothing, steers in proportion to its angle, and springs back to centre on release.
 */
export function SteeringWheel({ setSteer, sensitivity, demo, onTouch }: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const rotorRef = useRef<HTMLDivElement | null>(null)
  const markRef = useRef<HTMLDivElement | null>(null)
  const sensRef = useRef(sensitivity)
  const demoRef = useRef(demo)
  const touchRef = useRef(onTouch)
  const steerRef = useRef(setSteer)
  const st = useRef({ angle: 0, vel: 0, target: 0, dragging: false, pointerId: -1, last: 0, demoMix: 0 })

  useEffect(() => {
    sensRef.current = sensitivity
    demoRef.current = demo
    touchRef.current = onTouch
    steerRef.current = setSteer
  }, [sensitivity, demo, onTouch, setSteer])

  useEffect(() => {
    const s = st.current
    const frame = { raf: 0 }
    let prev = performance.now()
    const loop = (t: number) => {
      frame.raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, Math.max(0.001, (t - prev) / 1000))
      prev = t
      if (s.dragging) {
        // follow the finger, but never faster than a quick flick
        const before = s.angle
        s.angle += (s.target - s.angle) * (1 - Math.exp(-30 * dt))
        s.vel = (s.angle - before) / dt
      } else {
        // critically damped spring back to centre
        s.vel += (-180 * s.angle - 25 * s.vel) * dt
        s.angle += s.vel * dt
        if (Math.abs(s.angle) < 0.4 && Math.abs(s.vel) < 6) {
          s.angle = 0
          s.vel = 0
        }
      }
      s.angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, s.angle))
      // sent every frame so the car always follows the wheel, even after a pause
      steerRef.current(wheelToSteer(s.angle, sensRef.current))
      s.demoMix += ((demoRef.current && !s.dragging ? 1 : 0) - s.demoMix) * (1 - Math.exp(-4 * dt))
      const wiggle = s.demoMix * 26 * Math.sin(t / 420)
      if (rotorRef.current) rotorRef.current.style.transform = `rotate(${(s.angle + wiggle).toFixed(2)}deg)`
      if (markRef.current) markRef.current.style.opacity = Math.abs(s.angle) < 3 ? '1' : '0.55'
    }
    frame.raf = requestAnimationFrame(loop)

    const release = () => {
      s.dragging = false
      s.pointerId = -1
    }
    const onHide = () => {
      if (document.hidden) release()
    }
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      cancelAnimationFrame(frame.raf)
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', onHide)
      steerRef.current(0)
    }
  }, [])

  const pointerAngle = (e: React.PointerEvent) => {
    const r = rootRef.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    return { deg: (Math.atan2(dy, dx) * 180) / Math.PI, dist: Math.hypot(dx, dy) / (r.width / 2) }
  }

  const down = (e: React.PointerEvent) => {
    e.preventDefault()
    const s = st.current
    e.currentTarget.setPointerCapture(e.pointerId)
    s.dragging = true
    s.pointerId = e.pointerId
    s.target = s.angle // grabbing never makes the wheel jump
    s.last = pointerAngle(e).deg
    touchRef.current()
  }

  const move = (e: React.PointerEvent) => {
    const s = st.current
    if (!s.dragging || e.pointerId !== s.pointerId) return
    const { deg, dist } = pointerAngle(e)
    if (dist < HUB_RADIUS) return
    s.target = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, s.target + wrap(deg - s.last)))
    s.last = deg
  }

  const up = (e: React.PointerEvent) => {
    const s = st.current
    if (e.pointerId !== s.pointerId) return
    s.dragging = false
    s.pointerId = -1
  }

  return (
    <div className="relative" style={{ width: 'min(42vh, 44vw, 200px)', height: 'min(42vh, 44vw, 200px)' }}>
      {/* fixed centre index: the lit stripe on the wheel lines up with it when the wheel is straight */}
      <div
        ref={markRef}
        className="pointer-events-none absolute -top-2.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[7px] border-t-[10px] border-x-transparent border-t-[#b79dff] drop-shadow-[0_0_6px_rgba(160,140,255,0.9)]"
        aria-hidden="true"
      />
      <div
        ref={rootRef}
        role="slider"
        aria-label="Steering wheel"
        aria-valuemin={-MAX_ANGLE}
        aria-valuemax={MAX_ANGLE}
        aria-valuenow={0}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onContextMenu={(e) => e.preventDefault()}
        className="pointer-events-auto absolute inset-0 touch-none select-none rounded-full"
      >
        <div ref={rotorRef} className="absolute inset-0 will-change-transform">
          <svg viewBox="0 0 200 200" className="h-full w-full drop-shadow-[0_6px_16px_rgba(0,0,0,0.55)]" aria-hidden="true">
            <defs>
              <linearGradient id="wheel-rim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3a3f63" />
                <stop offset="0.5" stopColor="#151833" />
                <stop offset="1" stopColor="#2b2f55" />
              </linearGradient>
              <linearGradient id="wheel-grip" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#8b6cff" />
                <stop offset="1" stopColor="#2f6bff" />
              </linearGradient>
              <radialGradient id="wheel-hub" cx="0.4" cy="0.35" r="0.8">
                <stop offset="0" stopColor="#4a4f7e" />
                <stop offset="1" stopColor="#12142c" />
              </radialGradient>
            </defs>
            {/* spokes */}
            <path d="M100 100 L24 112 M100 100 L176 112 M100 100 L100 178" stroke="#1d2142" strokeWidth="17" strokeLinecap="round" />
            <path d="M100 100 L24 112 M100 100 L176 112 M100 100 L100 178" stroke="#4a4f7e" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
            {/* rim */}
            <circle cx="100" cy="100" r="86" fill="rgba(10,16,40,0.35)" stroke="url(#wheel-rim)" strokeWidth="20" />
            <circle cx="100" cy="100" r="95" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.6" />
            <circle cx="100" cy="100" r="77" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" />
            {/* side grips */}
            <path d="M16 78 A 86 86 0 0 0 16 122" fill="none" stroke="url(#wheel-grip)" strokeWidth="21" strokeLinecap="round" opacity="0.9" />
            <path d="M184 78 A 86 86 0 0 1 184 122" fill="none" stroke="url(#wheel-grip)" strokeWidth="21" strokeLinecap="round" opacity="0.9" />
            {/* centre stripe at 12 o'clock */}
            <rect x="94" y="5" width="12" height="22" rx="4" fill="#ffffff" />
            <rect x="97" y="8" width="6" height="16" rx="2" fill="#8b6cff" />
            {/* hub */}
            <circle cx="100" cy="100" r="31" fill="url(#wheel-hub)" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          </svg>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <ArcMark size={28} />
          </div>
        </div>
      </div>
    </div>
  )
}
