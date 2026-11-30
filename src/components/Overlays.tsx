import { Crosshair, Flag, Home, Pause, Play, RotateCcw, Star, TimerOff } from 'lucide-react'
import { TRACKS } from '@/game/data'
import { formatTime, toDisplaySpeed, unitLabel } from '@/game/format'
import type { RaceResult, SpeedUnit } from '@/game/types'
import { ArcMark, Btn, UsdcCoin } from './ui'

export function LoadingScreen({ progress, label, title = 'Arc Street Racing' }: { progress: number; label: string; title?: string }) {
  return (
    <div className="safe-pad absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-gradient-to-b from-[#0b1530] via-[#1d1670] to-[#2a4fd0]">
      <div className="flex flex-col items-center gap-3">
        <ArcMark size={56} />
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em]">{title}</h1>
      </div>
      <div className="flex w-[min(320px,80vw)] flex-col gap-2">
        <div className="h-2.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-arc-400 to-arc-300 transition-[width] duration-200" style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
        <div className="flex justify-between text-xs tabular-nums text-white/65">
          <span>{label}</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
      </div>
    </div>
  )
}

export function PauseMenu({
  onResume,
  onRestart,
  onMenu,
  onCalibrate,
}: {
  onResume: () => void
  onRestart: () => void
  onMenu: () => void
  onCalibrate: (() => void) | null
}) {
  return (
    <div className="safe-pad pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-[#0b1530]/70 backdrop-blur-sm">
      <div className="glass pop-in flex w-[min(340px,90vw)] flex-col gap-3 rounded-3xl p-5">
        <div className="flex items-center gap-2.5">
          <Pause size={22} className="text-arc-300" fill="currentColor" />
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">Paused</h2>
        </div>
        <Btn variant="primary" size="lg" icon={<Play size={20} fill="currentColor" />} onClick={onResume}>
          Resume
        </Btn>
        {onCalibrate && (
          <Btn icon={<Crosshair size={18} />} onClick={onCalibrate}>
            Set tilt neutral
          </Btn>
        )}
        <Btn icon={<RotateCcw size={18} />} onClick={onRestart}>
          Restart race
        </Btn>
        <Btn variant="ghost" icon={<Home size={18} />} onClick={onMenu}>
          Main menu
        </Btn>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col rounded-2xl bg-white/8 px-3 py-2">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">{label}</span>
      <span className="font-display text-lg font-bold tabular-nums tracking-tight">{value}</span>
    </div>
  )
}

export function ResultScreen({
  result,
  units,
  onRestart,
  onMenu,
}: {
  result: RaceResult
  units: SpeedUnit
  onRestart: () => void
  onMenu: () => void
}) {
  const track = TRACKS[result.track]
  return (
    <div className="safe-pad pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-[#0b1530]/75 backdrop-blur-sm">
      <div className="glass pop-in scroll-y flex max-h-full w-[min(460px,94vw)] flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              result.won ? 'bg-emerald-400 text-emerald-950' : 'bg-rose-500 text-white'
            }`}
          >
            {result.won ? <Flag size={26} /> : <TimerOff size={26} />}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-3xl font-bold leading-none tracking-[-0.03em]">
              {result.won ? 'Race complete' : "Time's up"}
            </h2>
            <p className="mt-1 text-sm text-white/65">
              {track.name}
              {result.won ? '' : `, ${Math.round(result.progress * 100)}% of the road`}
            </p>
          </div>
        </div>

        {result.won && (
          <div className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3">
            <div className="flex gap-1.5" aria-label={`${result.stars} of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={30}
                  className={n <= result.stars ? 'text-amber-300' : 'text-white/20'}
                  fill={n <= result.stars ? 'currentColor' : 'none'}
                />
              ))}
            </div>
            {result.isBest && (
              <span className="rounded-full bg-arc-500 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em]">New best</span>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Stat label="Time" value={formatTime(result.time)} />
          <Stat label="Credits earned" value={`+${result.coins}`} />
          <Stat label="Top speed" value={`${toDisplaySpeed(result.topSpeed, units)} ${unitLabel(units)}`} />
          <div className="flex items-center justify-between rounded-2xl bg-white/8 px-3 py-2">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">USDC coins</span>
              <span className="font-display text-lg font-bold tabular-nums tracking-tight">
                {result.usdcCoins} / {result.usdcTotal}
              </span>
            </div>
            <UsdcCoin size={28} />
          </div>
          <Stat label="Nitro picked up" value={String(result.pickups)} />
          <Stat label={result.won ? 'Best time' : 'Distance'} value={result.won ? formatTime(result.bestTime ?? result.time) : `${(result.distance / 1000).toFixed(2)} km`} />
        </div>

        <p className="text-[11px] leading-snug text-white/45">
          USDC coins are in-game collectibles only. They have no monetary value and are not real USDC.
        </p>

        <div className="flex flex-col gap-2.5 landscape:flex-row">
          <Btn variant="primary" size="lg" className="flex-1" icon={<RotateCcw size={20} />} onClick={onRestart}>
            {result.won ? 'Race again' : 'Try again'}
          </Btn>
          <Btn className="flex-1" icon={<Home size={18} />} onClick={onMenu}>
            Main menu
          </Btn>
        </div>
      </div>
    </div>
  )
}
