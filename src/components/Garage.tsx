import { Check, Coins } from 'lucide-react'
import { useState } from 'react'
import {
  CARS,
  COLORS,
  MAX_UPGRADE,
  UPGRADE_COSTS,
  UPGRADE_INFO,
  UPGRADE_KEYS,
  computeStats,
  getCar,
  statValue,
} from '@/game/data'
import type { CarId, SaveData, UpgradeKey } from '@/game/types'
import type { Screen } from '@/game/useGame'
import { CoinChip, Panel, Segmented, TopBar } from './ui'

const ZERO = { speed: 0, handling: 0, accel: 0, nitro: 0 }

interface Props {
  save: SaveData
  go: (s: Screen) => void
  selectCar: (id: CarId) => void
  setColor: (hex: string) => void
  buyUpgrade: (k: UpgradeKey) => void
}

function UpgradeRow({ k, save, buy }: { k: UpgradeKey; save: SaveData; buy: () => void }) {
  const car = getCar(save.selectedCar)
  const up = save.upgrades[save.selectedCar]
  const base = statValue(k, computeStats(car, ZERO))
  const now = statValue(k, computeStats(car, up))
  const level = up[k]
  const maxed = level >= MAX_UPGRADE
  const cost = UPGRADE_COSTS[level]
  const afford = !maxed && save.coins >= cost
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold">{UPGRADE_INFO[k].label}</span>
        <span className="text-[11px] text-white/55">{UPGRADE_INFO[k].hint}</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-arc-400 to-arc-500 transition-[width] duration-300" style={{ width: `${now * 100}%` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/45" style={{ width: `${base * 100}%` }} />
        </div>
        <div className="flex gap-0.5" aria-label={`Level ${level} of ${MAX_UPGRADE}`}>
          {Array.from({ length: MAX_UPGRADE }, (_, i) => (
            <span key={i} className={`h-2 w-2 rounded-sm ${i < level ? 'bg-arc-300' : 'bg-white/20'}`} />
          ))}
        </div>
        <button
          onClick={buy}
          disabled={!afford}
          aria-label={maxed ? `${UPGRADE_INFO[k].label} maxed` : `Upgrade ${UPGRADE_INFO[k].label} for ${cost} credits`}
          className={`inline-flex min-h-[40px] min-w-[84px] items-center justify-center gap-1 rounded-xl px-2.5 text-sm font-bold tabular-nums transition active:scale-95 disabled:active:scale-100 ${
            maxed
              ? 'bg-white/10 text-white/60'
              : afford
                ? 'bg-gradient-to-b from-[#4da3ff] to-[#2f6bff] text-white'
                : 'bg-white/10 text-white/45'
          }`}
        >
          {maxed ? (
            'MAX'
          ) : (
            <>
              <Coins size={14} className="text-amber-300" />
              {cost}
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export function Garage({ save, go, selectCar, setColor, buyUpgrade }: Props) {
  const [tab, setTab] = useState<'customize' | 'upgrade'>('customize')
  const color = save.colors[save.selectedCar]
  return (
    <div className="safe-pad pointer-events-none absolute inset-0 flex flex-col gap-3">
      <TopBar title="Garage" onBack={() => go('menu')} right={<CoinChip value={save.coins} />} />

      <div className="flex min-h-0 flex-1 flex-col justify-end landscape:flex-row landscape:justify-end">
        <Panel className="flex max-h-[48%] min-h-0 flex-col gap-3 landscape:max-h-none landscape:w-[340px]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold tracking-[-0.02em]">{getCar(save.selectedCar).name}</h3>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'customize', label: 'Style' },
                { value: 'upgrade', label: 'Upgrades' },
              ]}
            />
          </div>

          <div className="scroll-y flex min-h-0 flex-1 flex-col gap-4 pb-1">
            {tab === 'customize' ? (
              <>
                <section className="flex flex-col gap-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Choose car</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {CARS.map((c) => {
                      const on = c.id === save.selectedCar
                      return (
                        <button
                          key={c.id}
                          onClick={() => selectCar(c.id)}
                          aria-pressed={on}
                          className={`flex min-h-[56px] flex-col items-start justify-center rounded-2xl border px-2.5 py-2 text-left transition active:scale-[0.98] ${
                            on ? 'border-arc-300 bg-arc-500/25' : 'border-white/10 bg-white/5 hover:bg-white/10'
                          }`}
                        >
                          <span className="font-display text-[13px] font-bold leading-tight">{c.name}</span>
                          <span className="text-[10px] leading-tight text-white/60">{c.tagline}</span>
                        </button>
                      )
                    })}
                  </div>
                </section>
                <section className="flex flex-col gap-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Paint</h4>
                  <div className="flex flex-wrap gap-2.5">
                    {COLORS.map((c) => {
                      const on = c.hex === color
                      return (
                        <button
                          key={c.id}
                          onClick={() => setColor(c.hex)}
                          aria-label={c.name}
                          aria-pressed={on}
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition active:scale-90 ${
                            on ? 'border-white' : 'border-white/20'
                          }`}
                          style={{ background: c.hex }}
                        >
                          {on && <Check size={16} className={c.id === 'pearl' ? 'text-arc-900' : 'text-white'} />}
                        </button>
                      )
                    })}
                  </div>
                </section>
              </>
            ) : (
              <>
                {UPGRADE_KEYS.map((k) => (
                  <UpgradeRow key={k} k={k} save={save} buy={() => buyUpgrade(k)} />
                ))}
                <p className="text-[11px] text-white/50">Win races to earn credits. Upgrades are saved per car.</p>
              </>
            )}
          </div>
        </Panel>
      </div>
      <div className="h-6 shrink-0" />
    </div>
  )
}
