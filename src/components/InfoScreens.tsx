import { Coins, Flag, Gauge, Octagon, Timer, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Settings } from '@/game/types'
import type { Screen } from '@/game/useGame'
import { ArcMark, BuiltOnArc, Panel, Segmented, Slider, TopBar, UsdcCoin } from './ui'

function Shell({ title, go, children }: { title: string; go: (s: Screen) => void; children: ReactNode }) {
  return (
    <div className="safe-pad absolute inset-0 flex flex-col gap-3 bg-gradient-to-b from-[#0b1530]/85 to-[#0b1530]/95">
      <TopBar title={title} onBack={() => go('menu')} />
      <div className="scroll-y pointer-events-auto min-h-0 flex-1 pb-8">
        <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3">{children}</div>
      </div>
    </div>
  )
}

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="min-w-0">
        <div className="text-[15px] font-semibold">{title}</div>
        {hint && <div className="text-xs text-white/55">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

export function SettingsScreen({
  settings,
  update,
  go,
}: {
  settings: Settings
  update: (p: Partial<Settings>) => void
  go: (s: Screen) => void
}) {
  const onOff = [
    { value: 'on', label: 'On' },
    { value: 'off', label: 'Off' },
  ] as const
  return (
    <Shell title="Settings" go={go}>
      <Panel className="flex flex-col gap-1">
        <Row
          title="Steering sensitivity"
          hint={`${settings.steerSensitivity.toFixed(1)}x. Lower is calmer, higher steers more for the same wheel turn.`}
        >
          <div className="w-[190px]">
            <Slider
              label="Steering sensitivity"
              min={0.6}
              max={1.4}
              step={0.1}
              value={settings.steerSensitivity}
              onChange={(v) => update({ steerSensitivity: Math.round(v * 10) / 10 })}
            />
          </div>
        </Row>
      </Panel>

      <Panel className="flex flex-col divide-y divide-white/10">
        <Row title="Sound" hint="Engine and effects">
          <Segmented value={settings.sound ? 'on' : 'off'} options={[...onOff]} onChange={(v) => update({ sound: v === 'on' })} />
        </Row>
        <Row title="Vibration" hint="Haptics on impacts (supported phones)">
          <Segmented value={settings.vibration ? 'on' : 'off'} options={[...onOff]} onChange={(v) => update({ vibration: v === 'on' })} />
        </Row>
        <Row title="Graphics" hint="Low renders fewer pixels and trees">
          <Segmented
            value={settings.quality}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'high', label: 'High' },
            ]}
            onChange={(v) => update({ quality: v })}
          />
        </Row>
        <Row title="Speed unit">
          <Segmented
            value={settings.units}
            options={[
              { value: 'kmh', label: 'km/h' },
              { value: 'mph', label: 'mph' },
            ]}
            onChange={(v) => update({ units: v })}
          />
        </Row>
      </Panel>
      <p className="px-1 text-xs text-white/50">Graphics changes apply the next time a road loads.</p>
    </Shell>
  )
}

function SteerIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M3.5 13.5 9.8 12.6 M20.5 13.5 14.2 12.6 M12 14.2 V20.8" />
    </svg>
  )
}

const STEPS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <SteerIcon />, title: 'Steer with the wheel', body: 'Drag the wheel left or right with your finger. Small turns steer gently, bigger turns steer harder, and the wheel springs back to centre when you let go. Keyboard on desktop: arrow keys or A / D.' },
  { icon: <Octagon size={20} />, title: 'Brake and drift', body: 'Tap Brake to slow down. Hold Brake while steering at speed to drift through bends, which also charges nitro. Keyboard: S or Down.' },
  { icon: <Zap size={20} />, title: 'Nitro', body: 'Hold Nitro for a big speed boost. Collect blue canisters, drift and pass traffic closely to refill the tank. Keyboard: Space.' },
  { icon: <Coins size={20} />, title: 'Collect USDC coins', body: 'Drive through the blue USDC coins on the road to fill your coin counter and earn bonus credits. They are in-game collectibles only, with no monetary value.' },
  { icon: <Timer size={20} />, title: 'Beat the clock', body: 'Every checkpoint adds time. Finish before time runs out to complete the level and unlock the next one.' },
  { icon: <Gauge size={20} />, title: 'Avoid traffic and road works', body: 'Cones, barriers, broken-down cars and traffic cost speed. The barrier gently pushes you back onto the road. Bends push you outward, so steer into them or brake early.' },
  { icon: <Flag size={20} />, title: 'Earn and upgrade', body: 'Finishing earns credits and stars. Spend credits in the Garage on Speed, Handling, Acceleration and Nitro.' },
]

export function HowToPlayScreen({ go }: { go: (s: Screen) => void }) {
  return (
    <Shell title="How to play" go={go}>
      <div className="grid gap-3 landscape:grid-cols-2">
        {STEPS.map((s) => (
          <Panel key={s.title} className="flex gap-3 !p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-arc-500/30 text-arc-300">{s.icon}</div>
            <div>
              <h3 className="font-display text-base font-bold tracking-tight">{s.title}</h3>
              <p className="text-pretty text-[13px] leading-snug text-white/70">{s.body}</p>
            </div>
          </Panel>
        ))}
      </div>
    </Shell>
  )
}

export function AboutScreen({ go }: { go: (s: Screen) => void }) {
  return (
    <Shell title="About" go={go}>
      <Panel className="flex flex-col items-start gap-4">
        <div className="flex items-center gap-3">
          <ArcMark size={44} />
          <div>
            <h3 className="font-display text-2xl font-bold tracking-[-0.03em]">Arc Street Racing</h3>
            <p className="text-sm text-white/60">Version 1.0</p>
          </div>
        </div>
        <p className="text-pretty text-sm leading-relaxed text-white/75">
          A fast arcade racer for phones and desktop. Steer with the on-screen wheel and race through eight levels of highways, mountain roads and city streets against the clock, dodge traffic, drift
          through the bends and upgrade your car in the Garage.
        </p>
        <p className="text-pretty text-sm leading-relaxed text-white/75">
          The game runs fully in your browser. It needs no wallet and makes no payments or blockchain transactions. Progress is saved on
          this device.
        </p>
        <div className="flex items-start gap-2.5 rounded-2xl bg-white/8 p-3 text-xs leading-relaxed text-white/70">
          <UsdcCoin size={22} className="mt-0.5 shrink-0" />
          <span>USDC coins in the game are decorative in-game collectibles. Collecting them does not give you real USDC or anything of monetary value.</span>
        </div>
        <BuiltOnArc />
      </Panel>
    </Shell>
  )
}
