import { Flag, Route, Timer, TrafficCone } from 'lucide-react'
import { TRACK_LIST, getCar, type TrackDef } from '@/game/data'
import { formatTime } from '@/game/format'
import type { SaveData, TrackId } from '@/game/types'
import type { Screen } from '@/game/useGame'
import { Btn, TopBar } from './ui'

const ART: Record<TrackId, string> = {
  highway: 'linear-gradient(180deg,#262f8f 0%,#8a55d6 45%,#f6b9cf 62%,#2d2b4a 63%,#1d1c33 80%,#3a3e47 81%,#2b2e36 100%)',
  mountain: 'linear-gradient(180deg,#1f7be6 0%,#7fc2ff 40%,#e8f4ff 52%,#6b7a99 53%,#4f8f3b 70%,#3a3e47 71%,#2b2e36 100%)',
}

function TrackCard({
  track,
  selected,
  best,
  onSelect,
}: {
  track: TrackDef
  selected: boolean
  best: number | undefined
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={`glass pointer-events-auto flex flex-1 flex-col overflow-hidden rounded-3xl text-left transition active:scale-[0.99] ${
        selected ? 'border-arc-300 shadow-[0_0_0_2px_#7cc4ff,0_12px_40px_rgba(47,107,255,0.35)]' : ''
      }`}
    >
      <div className="relative h-20 w-full shrink-0 landscape:h-16 sm:h-24" style={{ background: ART[track.id] }}>
        <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/30 to-transparent" />
        <div className="absolute right-3 top-2 flex gap-0.5 text-[10px] font-bold uppercase tracking-widest text-white/90">
          {track.lanes} lanes
        </div>
      </div>
      <div className="flex flex-col gap-2 p-3.5">
        <h3 className="font-display text-xl font-bold tracking-[-0.02em]">{track.name}</h3>
        <p className="text-pretty text-[13px] leading-snug text-white/70">{track.blurb}</p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-white/80 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Route size={14} className="text-arc-300" />
            {(track.length / 1000).toFixed(1)} km
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Flag size={14} className="text-arc-300" />
            {track.checkpoints.length} checkpoints
          </span>
          <span className="inline-flex items-center gap-1.5">
            <TrafficCone size={14} className="text-arc-300" />
            {track.trafficCount > 10 ? 'Heavy' : 'Medium'} traffic
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Timer size={14} className="text-arc-300" />
            Best {best ? formatTime(best) : '--'}
          </span>
        </div>
      </div>
    </button>
  )
}

export function TrackSelect({
  save,
  go,
  selectTrack,
  start,
}: {
  save: SaveData
  go: (s: Screen) => void
  selectTrack: (id: TrackId) => void
  start: (id: TrackId) => void
}) {
  const car = getCar(save.selectedCar)
  return (
    <div className="safe-pad absolute inset-0 flex flex-col gap-3 bg-gradient-to-b from-[#0b1530]/80 to-[#0b1530]/92">
      <TopBar title="Choose your road" onBack={() => go('menu')} />
      <div className="scroll-y pointer-events-auto flex min-h-0 flex-1 flex-col gap-3 landscape:flex-row">
        {TRACK_LIST.map((t) => (
          <TrackCard
            key={t.id}
            track={t}
            selected={save.selectedTrack === t.id}
            best={save.bestTimes[t.id]}
            onSelect={() => selectTrack(t.id)}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 pb-7">
        <p className="hidden text-sm text-white/65 sm:block">
          Driving the <span className="font-semibold text-white">{car.name}</span>
        </p>
        <div className="flex flex-1 gap-2.5 sm:flex-none">
          <Btn className="flex-1 sm:flex-none" onClick={() => go('garage')}>
            Garage
          </Btn>
          <Btn variant="primary" size="lg" className="flex-[2] sm:flex-none sm:min-w-[200px]" onClick={() => start(save.selectedTrack)}>
            Start race
          </Btn>
        </div>
      </div>
    </div>
  )
}
