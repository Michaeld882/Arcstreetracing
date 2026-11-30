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
const { TRACKS, CARS, computeStats } = await import('../src/game/data')
const { Input } = await import('../src/game/input')
const { AudioEngine } = await import('../src/game/audio')
const { laneCenter } = await import('../src/game/physics')

for (const id of ['highway', 'mountain'] as const) {
  const track = TRACKS[id]
  const t0 = performance.now()
  const world = await createWorld(track, 'high')
  let meshes = 0
  let tris = 0
  world.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh) {
      meshes++
      const g = m.geometry
      const n = (g.index ? g.index.count : g.attributes.position.count) / 3
      tris += n * ((m as unknown as THREE.InstancedMesh).count ?? 1)
    }
  })
  console.log(`${id}: built in ${(performance.now() - t0).toFixed(0)}ms, meshes=${meshes}, tris(all)=${Math.round(tris)}`)

  const input = new Input()
  let result: unknown = null
  let lastHud: { phase: string; progress: number; timeLeft: number } | null = null
  const session = new RaceSession(world, {
    audio: new AudioEngine(),
    input,
    events: {
      onHud: (h) => (lastHud = h),
      onResult: (r) => (result = r),
      onGyro: () => {},
    },
    getSettings: () => ({ steering: 'buttons', tiltSensitivity: 1, tiltNeutral: 0, tiltInvert: false, sound: false, quality: 'high', units: 'kmh', vibration: false }),
    getBest: () => null,
  })
  const car = CARS[0]
  session.setCar(car, '#2f6bff', { speed: 0, handling: 0, accel: 0, nitro: 0 })
  session.reset('race')
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.4, 1500)
  const priv = session as unknown as {
    player: { s: number; d: number; v: number; vd: number; nitro: number; hitCooldown: number }
    nearMisses: number
    pickupsGot: number
    coinsGot: number
  }
  let hits = 0
  let prevCd = 0
  let frames = 0
  const dt = 1 / 60
  const stats = computeStats(car, { speed: 0, handling: 0, accel: 0, nitro: 0 })
  void stats
  while (!result && frames < 60 * 240) {
    const p = priv.player
    // bot: choose clearest lane, brake for slow cars in same lane, use nitro when available
    let bestLane = 0
    let bestScore = -1
    for (let lane = 0; lane < track.lanes; lane++) {
      const cx = laneCenter(track, lane)
      let clear = 200
      for (const c of session.traffic.cars) {
        if (!c.active || c.lane !== lane) continue
        const gap = c.s - p.s
        if (gap > -10 && gap < clear) clear = gap
      }
      const score = clear + (Math.abs(cx - p.d) < track.laneWidth / 2 ? 30 : 0)
      if (score > bestScore) {
        bestScore = score
        bestLane = lane
      }
    }
    const target = laneCenter(track, bestLane)
    const steer = Math.max(-1, Math.min(1, (target - p.d) * 0.5 - p.vd * 0.08))
    input.setButton('left', steer < -0.2)
    input.setButton('right', steer > 0.2)
    const sess = session as unknown as { traffic: { cars: { active: boolean; lane: number; s: number; v: number }[] } }
    let ownGap = 999
    for (const c of sess.traffic.cars) {
      if (c.active && Math.abs(laneCenter(track, c.lane) - p.d) < 2.2 && c.s > p.s) ownGap = Math.min(ownGap, c.s - p.s)
    }
    input.setButton('brake', ownGap < 18 && p.v > 22)
    input.setButton('nitro', p.nitro > 30)
    if (process.env.IDLE) {
      input.setButton('left', false)
      input.setButton('right', false)
      input.setButton('brake', false)
      input.setButton('nitro', false)
    }
    if (frames === 600 && process.env.PAUSE) {
      session.setPaused(true)
      const before = priv.player.s
      for (let i = 0; i < 120; i++) session.update(dt, cam, 720)
      if (priv.player.s !== before) throw new Error('moved while paused')
      session.setPaused(false)
      console.log('pause ok, phase', session.phase)
    }
    session.update(dt, cam, 720)
    if (p.hitCooldown > 0.65 && prevCd <= 0.65) hits++
    prevCd = p.hitCooldown
    frames++
    if (frames % 600 === 0) {
      const h = lastHud as unknown as { phase: string; progress: number; timeLeft: number; speed: number } | null
      console.log(`  t=${(frames / 60).toFixed(0)}s phase=${h?.phase} progress=${((h?.progress ?? 0) * 100).toFixed(0)}% left=${h?.timeLeft.toFixed(0)} v=${p.v.toFixed(0)}`)
    }
  }
  console.log(`${id} result:`, JSON.stringify(result), `hits=${hits} near=${priv.nearMisses} pickups=${priv.pickupsGot} coins=${priv.coinsGot}/${session.coins.total}`)
  if (Number.isNaN(priv.player.s) || Number.isNaN(priv.player.d)) throw new Error('NaN in player state')
}
console.log('OK')
