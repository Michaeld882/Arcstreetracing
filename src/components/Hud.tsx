import { Pause } from 'lucide-react'
import { formatClock, formatTime, toDisplaySpeed, unitLabel } from '@/game/format'
import type { HudState, SpeedUnit } from '@/game/types'
import { UsdcCoin } from './ui'

export function Hud({ hud, units, tilt, onPause }: { hud: HudState; units: SpeedUnit; tilt: boolean; onPause: () => void }) {
  const speed = toDisplaySpeed(hud.speed, units)
  const kmDone = (hud.distance / 1000).toFixed(2)
  const kmTotal = (hud.totalDistance / 1000).toFixed(1)
  const cpTotal = hud.checkpoints.length
  return (
    <div className="pointer-events-none absolute inset-0">
      {hud.boosting && (
        <>
          <div className="boost-lines absolute inset-0 opacity-70" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(47,107,255,0.35)_100%)]" />
        </>
      )}

      {/* top row */}
      <div className="safe-pad absolute inset-x-0 top-0 flex items-start justify-between gap-3">
        <div className="glass flex flex-col rounded-2xl px-3.5 py-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">Level {hud.level} · Time left</span>
          <span
            className={`font-display text-[34px] font-bold leading-none tabular-nums tracking-[-0.03em] ${
              hud.lowTime ? 'low-time text-rose-400' : ''
            }`}
          >
            {formatClock(hud.timeLeft)}
          </span>
          <span className="mt-0.5 text-[11px] tabular-nums text-white/60">Elapsed {formatTime(hud.elapsed)}</span>
        </div>

        <div className="glass flex min-w-0 max-w-[46%] flex-1 flex-col gap-1.5 rounded-2xl px-3.5 py-2 landscape:max-w-[360px]">
          <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-white/80">
            <span>
              CP {Math.min(hud.checkpointsPassed, cpTotal)}/{cpTotal}
            </span>
            <span>
              {kmDone} / {kmTotal} km
            </span>
          </div>
          <div className="relative h-2.5 rounded-full bg-white/15">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#8b6cff] to-arc-300"
              style={{ width: `${hud.progress * 100}%` }}
            />
            {hud.checkpoints.map((c, i) => (
              <span
                key={i}
                className={`absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded ${i < hud.checkpointsPassed ? 'bg-emerald-300' : 'bg-white/70'}`}
                style={{ left: `${c * 100}%` }}
              />
            ))}
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-arc-500"
              style={{ left: `${hud.progress * 100}%` }}
            />
          </div>
        </div>

        <button
          onClick={onPause}
          aria-label="Pause"
          className="glass pointer-events-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition active:scale-95"
        >
          <Pause size={22} fill="currentColor" />
        </button>
      </div>

      {/* USDC coin counter (in-game collectible) */}
      <div className="safe-pad absolute right-0 top-[64px] landscape:top-[66px]">
        <div className="glass relative flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5" aria-label="USDC coins collected">
          <span key={hud.coins} className={hud.coins > 0 ? 'coin-bump flex' : 'flex'}>
            <UsdcCoin size={28} />
          </span>
          <span className="font-display text-lg font-bold tabular-nums leading-none">{hud.coins}</span>
          <span className="text-[11px] font-semibold tabular-nums text-white/55">/ {hud.coinsTotal}</span>
          {hud.coins > 0 && (
            <span
              key={hud.coins}
              className="coin-plus pointer-events-none absolute -bottom-1 right-3 font-display text-sm font-bold text-[#b9c8ff]"
            >
              +{hud.coinGain}
            </span>
          )}
        </div>
      </div>

      {/* toast */}
      {hud.toast && (
        <div className="absolute inset-x-0 top-[96px] flex justify-center landscape:top-[84px]">
          <div
            key={hud.toast.id}
            className={`toast-in rounded-full px-4 py-1.5 font-display text-sm font-bold tracking-tight shadow-lg ${
              hud.toast.tone === 'good' ? 'bg-emerald-400 text-emerald-950' : hud.toast.tone === 'warn' ? 'bg-amber-300 text-amber-950' : 'bg-white text-arc-900'
            }`}
          >
            {hud.toast.text}
          </div>
        </div>
      )}

      {/* countdown */}
      {hud.countdown >= 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            key={hud.countdown}
            className="count-pop font-display text-[120px] font-bold leading-none tracking-[-0.05em] text-white drop-shadow-[0_6px_30px_rgba(47,107,255,0.8)]"
          >
            {hud.countdown === 0 ? 'GO' : hud.countdown}
          </div>
        </div>
      )}

      {/* speed and nitro */}
      <div className="absolute inset-x-0 bottom-[44px] flex flex-col items-center gap-1 portrait:bottom-[176px]">
        {hud.drifting && (
          <span className="rounded-full bg-amber-300 px-3 py-0.5 font-display text-xs font-bold uppercase tracking-[0.16em] text-amber-950">
            Drift +nitro
          </span>
        )}
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-[56px] font-bold leading-none tabular-nums tracking-[-0.04em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
            {speed}
          </span>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-white/70">{unitLabel(units)}</span>
        </div>
        {tilt && (
          <div className="relative h-1.5 w-[140px] rounded-full bg-white/15" aria-hidden="true">
            <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-y-1/2 bg-white/50" />
            <span
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#b79dff] shadow-[0_0_10px_rgba(160,140,255,0.9)]"
              style={{ left: `${50 + hud.steer * 50}%` }}
            />
          </div>
        )}
        <div className="glass flex w-[190px] items-center gap-2 rounded-full px-2.5 py-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-arc-300">Nitro</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full rounded-full transition-[width] duration-100 ${
                hud.boosting ? 'bg-gradient-to-r from-white to-arc-300' : 'bg-gradient-to-r from-[#8b6cff] to-arc-300'
              }`}
              style={{ width: `${hud.nitro * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
