import { ChevronLeft, ChevronRight, OctagonMinus, Zap } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { ControlName } from '@/game/input'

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
  showSteer,
  nitroReady,
  boosting,
}: {
  setControl: (name: ControlName, down: boolean) => void
  showSteer: boolean
  nitroReady: boolean
  boosting: boolean
}) {
  const brake = (
    <HoldButton
      name="brake"
      setControl={setControl}
      label="Brake and drift"
      className="h-[84px] w-[84px] flex-col gap-0.5 text-[10px] font-bold uppercase tracking-widest"
      activeClass="bg-rose-500/60"
    >
      <OctagonMinus size={30} />
      Brake
    </HoldButton>
  )
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-[max(env(safe-area-inset-left),14px)] pb-[max(env(safe-area-inset-bottom),14px)] portrait:pb-14">
      {showSteer ? (
        <div className="flex gap-3">
          <HoldButton
            name="left"
            setControl={setControl}
            label="Steer left"
            className="h-[84px] w-[84px] landscape:h-[92px] landscape:w-[92px]"
            activeClass="bg-white/30"
          >
            <ChevronLeft size={44} strokeWidth={2.5} />
          </HoldButton>
          <HoldButton
            name="right"
            setControl={setControl}
            label="Steer right"
            className="h-[84px] w-[84px] landscape:h-[92px] landscape:w-[92px]"
            activeClass="bg-white/30"
          >
            <ChevronRight size={44} strokeWidth={2.5} />
          </HoldButton>
        </div>
      ) : (
        brake
      )}
      <div className="flex items-end gap-3">
        {showSteer && brake}
        <HoldButton
          name="nitro"
          setControl={setControl}
          label="Nitro boost"
          className={`h-[100px] w-[100px] flex-col gap-0.5 rounded-full text-[11px] font-bold uppercase tracking-widest ${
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
