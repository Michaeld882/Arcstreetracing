import { ArrowLeftRight, Coins, Crosshair, Flag, Gauge, Octagon, Smartphone, Timer, Zap } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { GyroStatus, Settings } from '@/game/types'
import type { Screen } from '@/game/useGame'
import { ArcMark, Btn, BuiltOnArc, Panel, Segmented, Slider, TopBar, UsdcCoin } from './ui'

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

const GYRO_TEXT: Record<GyroStatus, string> = {
  idle: 'Motion sensors are off. Tap Enable to turn them on.',
  waiting: 'Waiting for the motion sensors...',
  active: 'Motion sensors are working. Tilt your phone like a steering wheel.',
  denied: 'Motion access was denied. Allow it in your browser settings, or switch to Buttons.',
  unavailable: 'No motion sensor found here. On-screen steering buttons are used instead.',
}

function TiltMeter({ getTilt, active }: { getTilt: () => { angle: number; steer: number }; active: boolean }) {
  const [tilt, setTilt] = useState({ angle: 0, steer: 0 })
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setTilt(getTilt()), 50)
    return () => clearInterval(id)
  }, [active, getTilt])
  const steer = active ? tilt.steer : 0
  return (
    <div className="flex flex-col gap-1.5" aria-label="Live tilt reading">
      <div className="relative h-3 rounded-full bg-white/12">
        <span className="absolute left-1/2 top-0 h-3 w-px bg-white/50" />
        <span
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-[#b79dff] to-[#4d7dff] shadow-[0_0_14px_rgba(139,108,255,0.8)] transition-[left] duration-75"
          style={{ left: `${50 + steer * 50}%` }}
        />
      </div>
      <div className="flex justify-between text-[11px] tabular-nums text-white/55">
        <span>Left</span>
        <span>{active ? `${tilt.angle.toFixed(0)} deg` : '--'}</span>
        <span>Right</span>
      </div>
    </div>
  )
}

export function SettingsScreen({
  settings,
  update,
  go,
  gyroStatus,
  enableTilt,
  calibrate,
  getTilt,
}: {
  settings: Settings
  update: (p: Partial<Settings>) => void
  go: (s: Screen) => void
  gyroStatus: GyroStatus
  enableTilt: () => void
  calibrate: () => void
  getTilt: () => { angle: number; steer: number }
}) {
  const [calibrated, setCalibrated] = useState(false)
  const onOff = [
    { value: 'on', label: 'On' },
    { value: 'off', label: 'Off' },
  ] as const
  const tiltOn = settings.steering === 'tilt'
  const active = gyroStatus === 'active'
  return (
    <Shell title="Settings" go={go}>
      <Panel className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Smartphone size={18} className="text-[#b79dff]" />
          <h3 className="font-display text-lg font-bold tracking-[-0.02em]">Steering</h3>
        </div>
        <Row title="Mode" hint="Tilt your phone left and right to steer">
          <Segmented
            value={settings.steering}
            options={[
              { value: 'tilt', label: 'Tilt' },
              { value: 'buttons', label: 'Buttons' },
            ]}
            onChange={(v) => update({ steering: v })}
          />
        </Row>
        {tiltOn && (
          <>
            <Row title="Tilt sensitivity" hint={`${settings.tiltSensitivity.toFixed(1)}x. Lower is calmer, higher turns with less tilt.`}>
              <div className="w-[190px]">
                <Slider
                  label="Tilt sensitivity"
                  min={0.5}
                  max={1.5}
                  step={0.1}
                  value={settings.tiltSensitivity}
                  onChange={(v) => update({ tiltSensitivity: Math.round(v * 10) / 10 })}
                />
              </div>
            </Row>
            <Row title="Dead zone" hint={`${settings.tiltDeadzone.toFixed(1)} deg around neutral is ignored`}>
              <div className="w-[190px]">
                <Slider
                  label="Tilt dead zone"
                  min={1}
                  max={8}
                  step={0.5}
                  value={settings.tiltDeadzone}
                  onChange={(v) => update({ tiltDeadzone: v })}
                />
              </div>
            </Row>
            <Row title="Invert tilt" hint="Use if the car steers the wrong way">
              <Segmented value={settings.tiltInvert ? 'on' : 'off'} options={[...onOff]} onChange={(v) => update({ tiltInvert: v === 'on' })} />
            </Row>
            <TiltMeter getTilt={getTilt} active={active} />
            <p className="text-xs text-white/60">{GYRO_TEXT[gyroStatus]}</p>
            <div className="flex flex-wrap gap-2">
              {!active && (
                <Btn variant="primary" onClick={enableTilt} disabled={gyroStatus === 'waiting'}>
                  Enable motion sensors
                </Btn>
              )}
              <Btn
                icon={<Crosshair size={18} />}
                disabled={!active}
                onClick={() => {
                  calibrate()
                  setCalibrated(true)
                  setTimeout(() => setCalibrated(false), 1600)
                }}
              >
                {calibrated ? 'Neutral saved' : 'Calibrate neutral'}
              </Btn>
            </div>
            <p className="text-[11px] text-white/45">
              To calibrate, hold your phone the way you like to play and tap Calibrate. That position becomes straight ahead.
            </p>
          </>
        )}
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

const STEPS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <Smartphone size={20} />, title: 'Tilt to steer', body: 'Hold your phone like a steering wheel. Tilt left to steer left and right to steer right. The car accelerates on its own. Adjust sensitivity and set your neutral position in Settings.' },
  { icon: <ArrowLeftRight size={20} />, title: 'No motion sensor?', body: 'On-screen steering buttons appear automatically, or pick Buttons in Settings. Keyboard: arrow keys or A / D.' },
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
          A fast arcade racer for phones and desktop. Steer by tilting your phone and race through eight levels of highways, mountain roads and city streets against the clock, dodge traffic, drift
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
