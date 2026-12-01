import { Check, Lock, Star } from 'lucide-react'
import { LEVEL_LIST, isLevelUnlocked, levelById, type EnvKind, type TrackDef } from '@/game/data'
import { formatTime } from '@/game/format'
import type { LevelRecord, SaveData, TrackId } from '@/game/types'
import type { Screen } from '@/game/useGame'
import { Btn, TopBar } from './ui'

const ART: Record<string, string> = {
  sunset: 'linear-gradient(180deg,#3566d6 0%,#ff9a62 55%,#ffd9a8 66%,#4b8837 67%,#3a3e47 78%,#2b2e36 100%)',
  alpine: 'linear-gradient(180deg,#1f7be6 0%,#7fc2ff 40%,#e8f4ff 52%,#6b7a99 53%,#4f8f3b 70%,#3a3e47 71%,#2b2e36 100%)',
  dusk: 'linear-gradient(180deg,#262f8f 0%,#8a55d6 45%,#f6b9cf 62%,#2d2b4a 63%,#1d1c33 80%,#3a3e47 81%,#2b2e36 100%)',
  night: 'linear-gradient(180deg,#050818 0%,#161a56 50%,#34307a 66%,#1f3326 67%,#2b2e36 78%,#1d2028 100%)',
  dawn: 'linear-gradient(180deg,#3b3a8f 0%,#e0789a 45%,#ffd0a8 58%,#6b7a99 59%,#4f8f3b 72%,#3a3e47 73%,#2b2e36 100%)',
  day: 'linear-gradient(180deg,#2a7be8 0%,#8cc8ff 50%,#dff1ff 62%,#454360 63%,#3a3e47 78%,#2b2e36 100%)',
  golden: 'linear-gradient(180deg,#2a6bd6 0%,#ffc56a 50%,#fff0c4 64%,#4b8837 65%,#3a3e47 78%,#2b2e36 100%)',
  neon: 'linear-gradient(180deg,#0a0630 0%,#3d1a85 50%,#a03fb5 64%,#1d1c33 65%,#2b2e36 80%,#1d2028 100%)',
}

const ART_BY_LEVEL = ['sunset', 'alpine', 'dusk', 'night', 'dawn', 'day', 'golden', 'neon']

const ENV_LABEL: Record<EnvKind, string> = { highway: 'Highway', city: 'City', mountain: 'Mountain' }

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={13} className={i <= n ? 'text-amber-300' : 'text-white/20'} fill={i <= n ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}

function LevelCard({
  track,
  record,
  locked,
  selected,
  onSelect,
}: {
  track: TrackDef
  record: LevelRecord | undefined
  locked: boolean
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      disabled={locked}
      aria-pressed={selected}
      aria-label={`Level ${track.level}, ${track.name}${locked ? ', locked' : record ? ', completed' : ''}`}
      className={`glass relative flex flex-col overflow-hidden rounded-2xl text-left transition active:scale-[0.98] disabled:active:scale-100 ${
        selected && !locked ? 'border-[#a68bff] shadow-[0_0_0_2px_#a68bff,0_10px_30px_rgba(110,90,255,0.35)]' : ''
      } ${locked ? 'opacity-55' : ''}`}
    >
      <div className="relative h-14 w-full shrink-0 sm:h-[72px]" style={{ background: ART[ART_BY_LEVEL[track.level - 1]], filter: locked ? 'grayscale(0.9)' : undefined }}>
        <span className="absolute left-2 top-1.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-black/45 px-2 font-display text-sm font-bold">
          {track.level}
        </span>
        <span className="absolute right-2 top-1.5 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/85">
          {ENV_LABEL[track.env]}
        </span>
        {locked && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/35">
            <Lock size={22} />
          </span>
        )}
        {record && !locked && (
          <span className="absolute bottom-1.5 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-emerald-950">
            <Check size={15} strokeWidth={3} />
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 p-2.5">
        <h3 className="font-display text-[15px] font-bold leading-tight tracking-[-0.02em]">{track.name}</h3>
        <div className="flex items-center justify-between text-[11px] text-white/65">
          <span className="flex gap-0.5" aria-label={`Difficulty ${track.difficulty} of 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={`h-1.5 w-3 rounded-sm ${i <= track.difficulty ? 'bg-[#a68bff]' : 'bg-white/15'}`} />
            ))}
          </span>
          <span className="tabular-nums">{(track.length / 1000).toFixed(1)} km</span>
        </div>
        {locked ? (
          <p className="text-[11px] text-white/55">Finish level {track.level - 1} to unlock</p>
        ) : record ? (
          <div className="flex flex-col gap-0.5 text-[11px] tabular-nums text-white/80">
            <div className="flex items-center justify-between">
              <Stars n={record.stars} />
              <span>{formatTime(record.time)}</span>
            </div>
            <span className="text-white/55">
              Score {record.score.toLocaleString()} · {record.coins} coins
            </span>
          </div>
        ) : (
          <p className="text-[11px] font-semibold text-arc-300">Ready to race</p>
        )}
      </div>
    </button>
  )
}

export function LevelSelect({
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
  const selected = levelById(save.selectedTrack)
  const selUnlocked = isLevelUnlocked(save.levels, selected.level)
  const done = LEVEL_LIST.filter((l) => save.levels[l.id]).length
  return (
    <div className="safe-pad absolute inset-0 flex flex-col gap-3 bg-gradient-to-b from-[#150f3a]/85 to-[#0b1530]/95">
      <TopBar
        title="Select level"
        onBack={() => go('menu')}
        right={
          <span className="glass rounded-full px-3 py-1.5 text-sm font-semibold tabular-nums">
            {done} / {LEVEL_LIST.length} completed
          </span>
        }
      />
      <div className="scroll-y pointer-events-auto min-h-0 flex-1">
        <div className="grid grid-cols-2 gap-2.5 pb-2 landscape:grid-cols-4 sm:grid-cols-4">
          {LEVEL_LIST.map((t) => {
            const locked = !isLevelUnlocked(save.levels, t.level)
            return (
              <LevelCard
                key={t.id}
                track={t}
                record={save.levels[t.id]}
                locked={locked}
                selected={selected.id === t.id}
                onSelect={() => selectTrack(t.id)}
              />
            )
          })}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 pb-7">
        <p className="hidden min-w-0 flex-1 text-pretty text-sm text-white/70 sm:block">
          <span className="font-semibold text-white">
            {selected.level}. {selected.name}
          </span>
          {' '}
          {selected.blurb}
        </p>
        <div className="flex flex-1 gap-2.5 sm:flex-none">
          <Btn className="flex-1 sm:flex-none" onClick={() => go('garage')}>
            Garage
          </Btn>
          <Btn
            variant="primary"
            size="lg"
            className="flex-[2] sm:min-w-[200px] sm:flex-none"
            disabled={!selUnlocked}
            onClick={() => start(selected.id)}
          >
            {save.levels[selected.id] ? `Replay level ${selected.level}` : `Start level ${selected.level}`}
          </Btn>
        </div>
      </div>
    </div>
  )
}
