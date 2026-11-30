import { Info, Play, Settings, Wrench, BookOpen } from 'lucide-react'
import { getCar } from '@/game/data'
import type { SaveData } from '@/game/types'
import type { Screen } from '@/game/useGame'
import { ArcMark, Btn, BuiltOnArc, CoinChip } from './ui'

export function MainMenu({ save, go }: { save: SaveData; go: (s: Screen) => void }) {
  const car = getCar(save.selectedCar)
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
      <div className="absolute inset-0 bg-gradient-to-t from-[#150f3a]/90 via-[#0b1530]/25 to-transparent landscape:bg-gradient-to-r landscape:from-[#150f3a]/90 landscape:via-[#0b1530]/35 landscape:to-transparent" />
      <div className="safe-pad relative flex items-start justify-end">
        <div className="pointer-events-auto">
          <CoinChip value={save.coins} />
        </div>
      </div>

      <div className="safe-pad relative flex flex-col gap-4 pb-12 landscape:pb-12">
        <div className="pop-in flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <ArcMark size={30} />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-arc-300">Arcade racing</span>
          </div>
          <h1 className="font-display text-[44px] font-bold leading-[0.92] tracking-[-0.04em] landscape:text-[46px]">
            Arc
            <br />
            <span className="bg-gradient-to-r from-white via-arc-300 to-[#b79dff] bg-clip-text text-transparent">Street Racing</span>
          </h1>
          <p className="text-sm text-white/70">
            {car.name} ready. Beat the clock, grab nitro, chase the finish.
          </p>
        </div>

        <div className="pointer-events-auto grid w-full max-w-[340px] grid-cols-2 gap-2.5">
          <Btn variant="primary" size="lg" className="col-span-2" icon={<Play size={22} fill="currentColor" />} onClick={() => go('tracks')}>
            Play
          </Btn>
          <Btn icon={<Wrench size={18} />} onClick={() => go('garage')}>
            Garage
          </Btn>
          <Btn icon={<Settings size={18} />} onClick={() => go('settings')}>
            Settings
          </Btn>
          <Btn icon={<BookOpen size={18} />} onClick={() => go('howto')}>
            How to Play
          </Btn>
          <Btn icon={<Info size={18} />} onClick={() => go('about')}>
            About
          </Btn>
        </div>

        <BuiltOnArc className="self-start" />
      </div>
    </div>
  )
}
