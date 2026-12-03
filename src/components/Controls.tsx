import { OctagonMinus, Zap } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import type { ControlName } from '@/game/input'
import { SteeringWheel } from './SteeringWheel'

function HoldButton({
  name,
  setControl,
  label,
  className,
  activeClass,
  children,
}: {
  name: ControlName
  setControl: (name: ControlName, down: boolean) => void
  label: string
  className: string
  activeClass: string
  children: ReactNode
}) {
  const [down, setDown] = useState(false)
  const set = (v: boolean) => {
    setControl(name, v)
    setDown(v)
  }
  return (
    <button
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        set(true)
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`pointer-events-auto flex touch-none select-none items-center justify-center rounded-3xl border border-white/20 backdrop-blur-md transition-transform duration-75 ${
        down ? `scale-95 ${activeClass}` : 'bg-[#0a1430]/55'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Controls({
  setControl,
  setSteer,
  sensitivity,
  showTutorial,
  nitroReady,
  boosting,
}: {
  setControl: (name: ControlName, down: boolean) => void
  setSteer: (v: number) => void
  sensitivity: number
  showTutorial: boolean
  nitroReady: boolean
  boosting: boolean
}) {
  const [touched, setTouched] = useState(false)
  const onTouch = useCallback(() => setTouched(true), [])
  const demo = showTutorial && !touched
  return (
    <div className="pointer-events-none absolute inset-0">
      {/* brake: lower left */}
      <div className="absolute bottom-[max(env(safe-area-inset-bottom),16px)] left-[max(env(safe-area-inset-left),14px)]">
        <HoldButton
          name="brake"
          setControl={setControl}
          label="Brake and drift"
          className="h-[88px] w-[88px] flex-col gap-0.5 text-[10px] font-bold uppercase tracking-widest"
          activeClass="bg-rose-500/60"
        >
          <OctagonMinus size={30} />
          Brake
        </HoldButton>
      </div>

      {/* steering wheel: bottom centre, above the footer badge */}
      <div className="absolute inset-x-0 bottom-[max(env(safe-area-inset-bottom),40px)] flex flex-col items-center gap-2">
        {demo && (
          <div className="pop-in pointer-events-none rounded-full bg-white px-3.5 py-1.5 text-center font-display text-[13px] font-bold tracking-tight text-arc-900 shadow-lg">
            Drag the wheel left/right to steer
          </div>
        )}
        <SteeringWheel setSteer={setSteer} sensitivity={sensitivity} demo={demo} onTouch={onTouch} />
      </div>

      {/* nitro: lower right */}
      <div className="absolute bottom-[max(env(safe-area-inset-bottom),16px)] right-[max(env(safe-area-inset-right),14px)]">
        <HoldButton
          name="nitro"
          setControl={setControl}
          label="Nitro boost"
          className={`h-[96px] w-[96px] flex-col gap-0.5 rounded-full text-[11px] font-bold uppercase tracking-widest ${
            nitroReady ? 'border-[#a68bff]/80 shadow-[0_0_28px_rgba(139,108,255,0.6)]' : 'opacity-70'
          } ${boosting ? 'shadow-[0_0_44px_rgba(160,140,255,0.95)]' : ''}`}
          activeClass="bg-[#6b4cff]/80"
        >
          <Zap size={36} fill="currentColor" />
          Nitro
        </HoldButton>
      </div>
    </div>
  )
}
