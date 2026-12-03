// Headless smoke test: builds both worlds and drives a bot through a full race. Not part of the app.
import * as THREE from 'three'

const ctx: Record<string, unknown> = {}
const proxy = new Proxy(ctx, {
  get: (t, k: string) => {
    if (k in t) return t[k]
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} })
    return () => {}
  },
  set: (t, k: string, v) => {
    t[k] = v
    return true
  },
})
;(globalThis as unknown as { document: unknown }).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => proxy }),
}

const { createWorld } = await import('../src/game/world')
const { RaceSession } = await import('../src/game/session')
const { LEVEL_LIST, CARS, isLevelUnlocked } = await import('../src/game/data')
const { Input } = await import('../src/game/input')
const { AudioEngine } = await import('../src/game/audio')
const { laneCenter, createPlayer, stepPlayer } = await import('../src/game/physics')
const { computeStats } = await import('../src/game/data')
const { makePoint } = await import('../src/game/track')

const car = CARS[0]
const noUp = { speed: 0, handling: 0, accel: 0, nitro: 0 }
const stats = computeStats(car, noUp)
const dt = 1 / 60
const pt = makePoint()

// ---- steering wheel mapping and release behaviour
{
  const { wheelToSteer } = await import('../src/components/SteeringWheel')
  const vals = [0, 10, 30, 60, 90, 120].map((a) => wheelToSteer(a, 1))
  console.log('wheel angle 0,10,30,60,90,120 ->', vals.map((v) => v.toFixed(2)).join(' '))
  for (let i = 1; i < vals.length; i++) if (vals[i] < vals[i - 1]) throw new Error('wheel mapping not monotonic')
  if (wheelToSteer(-60, 1) !== -wheelToSteer(60, 1)) throw new Error('wheel mapping not symmetric')
  if (vals[1] > 0.12 || vals[5] < 0.99) throw new Error('wheel mapping range off')
  // spring return, same constants as the component
  let angle = 100
  let vel = 0
  let t = 0
  while (t < 2 && !(Math.abs(angle) < 0.4 && Math.abs(vel) < 6)) {
    vel += (-180 * angle - 25 * vel) * dt
    angle += vel * dt
    t += dt
  }
  console.log(`wheel returns to centre in ${t.toFixed(2)}s`)
  if (t >= 1) throw new Error('wheel too slow to recentre')
}

// ---- unit checks on the steering servo and barrier behaviour
{
  const track = LEVEL_LIST[0]
  const { TrackPath } = await import('../src/game/track')
  const path = new TrackPath(track)
  const p = createPlayer(100)
  p.v = 50
  let maxStep = 0
  let prev = 0
  for (let i = 0; i < 90; i++) {
    stepPlayer(p, { steer: i < 45 ? 1 : -1, brake: false, nitro: false, throttle: true }, stats, track, path, dt)
    maxStep = Math.max(maxStep, Math.abs(p.steer - prev))
    prev = p.steer
  }
  console.log(`steer servo: max change per frame ${maxStep.toFixed(3)} (full flip 1 to -1 allowed)`)
  if (maxStep > 0.12) throw new Error('steering changes too abruptly')

  // hold full right into the barrier for 4 s, then let go: must come back and keep speed
  const q = createPlayer(100)
  q.v = 45
  for (let i = 0; i < 240; i++) stepPlayer(q, { steer: 1, brake: false, nitro: false, throttle: true }, stats, track, path, dt)
  const vAtWall = q.v
  const half = (track.lanes * track.laneWidth) / 2
  for (let i = 0; i < 120; i++) stepPlayer(q, { steer: 0, brake: false, nitro: false, throttle: true }, stats, track, path, dt)
  console.log(`wall: v while pinned ${vAtWall.toFixed(1)}, after release d=${q.d.toFixed(2)} of +-${half.toFixed(1)}, v=${q.v.toFixed(1)}`)
  if (vAtWall < 30 || Math.abs(q.d) > half - 1.0) throw new Error('car gets stuck on the barrier')
}

for (const track of LEVEL_LIST) {
  for (const mode of ['pro', 'casual'] as const) {
    const world = await createWorld(track, 'high')
    const input = new Input()
    let result: { won: boolean; time: number; stars: number; usdcCoins: number; usdcTotal: number; score: number } | null = null
    const session = new RaceSession(world, {
      audio: new AudioEngine(),
      input,
      events: { onHud: () => {}, onResult: (r) => (result = r) },
      getSettings: () => ({
        steerSensitivity: 1,
        sound: false, quality: 'high', units: 'kmh', vibration: false,
      }),
      getBest: () => null,
    })
    session.setCar(car, '#2f6bff', noUp)
    session.reset('race')
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.4, 1500)
    const priv = session as unknown as {
      player: { s: number; d: number; v: number; vd: number; nitro: number; hitCooldown: number }
    }
    let hits = 0
    let prevCd = 0
    let frames = 0
    let stuck = 0
    let lastS = 0
    let maxStuck = 0
    while (!result && frames < 60 * 400) {
      const p = priv.player
      let bestLane = 0
      let bestScore = -1
      for (let lane = 0; lane < track.lanes; lane++) {
        const cx = laneCenter(track, lane)
        const clear = session.traffic.laneClearance(cx, p.s, 200)
        const score = clear + (Math.abs(cx - p.d) < track.laneWidth / 2 ? 30 : 0)
        if (score > bestScore) {
          bestScore = score
          bestLane = lane
        }
      }
      const target = laneCenter(track, bestLane)
      const lag = mode === 'casual' ? 0.28 : 0.4
      input.analog = Math.max(-1, Math.min(1, (target - p.d) * lag - p.vd * 0.07))
      const ownClear = session.traffic.laneClearance(p.d, p.s, 120)
      world.path.at(p.s + 25, pt)
      const sharp = Math.abs(pt.k) * p.v * p.v * track.centrifugal > (mode === 'casual' ? 6 : 9)
      input.setButton('brake', (ownClear < 20 && p.v > 24) || (mode === 'casual' && sharp && p.v > 30))
      input.setButton('nitro', mode === 'pro' && p.nitro > 30)
      session.update(dt, cam, 720)
      if (p.hitCooldown > 0.65 && prevCd <= 0.65) hits++
      prevCd = p.hitCooldown
      // stuck detector: no forward progress for > 1.5 s
      if (session.phase === 'racing' && p.s - lastS < 0.05) stuck++
      else stuck = 0
      lastS = p.s
      maxStuck = Math.max(maxStuck, stuck)
      frames++
    }
    const r = result as { won: boolean; time: number; stars: number; usdcCoins: number; usdcTotal: number; score: number } | null
    console.log(
      `L${track.level} ${track.name.padEnd(24)} ${mode.padEnd(6)} ${r?.won ? 'WIN ' : 'LOSE'} t=${(r?.time ?? 0).toFixed(1)}s stars=${r?.stars} coins=${r?.usdcCoins}/${r?.usdcTotal} traffic=${track.trafficCount} obst=${session.traffic.obstacles.length} hits=${hits} maxStuck=${(maxStuck / 60).toFixed(1)}s`,
    )
    if (maxStuck > 90) throw new Error(`car stuck on level ${track.level}`)
    if (!r) throw new Error('race did not finish')
    if (mode === 'pro' && !r.won) throw new Error(`pro bot lost level ${track.level}`)
    session.dispose()
    world.dispose()
  }
}

// ---- unlock rules
{
  const done: Record<string, boolean> = {}
  const ok1 = isLevelUnlocked(done, 1)
  const ok2 = isLevelUnlocked(done, 2)
  done.level1 = true
  const ok2b = isLevelUnlocked(done, 2)
  const ok3 = isLevelUnlocked(done, 3)
  console.log(`unlock: L1=${ok1} L2(before)=${ok2} L2(after clearing L1)=${ok2b} L3=${ok3}`)
  if (!ok1 || ok2 || !ok2b || ok3) throw new Error('unlock rules broken')
}
console.log('OK')
