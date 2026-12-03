import * as THREE from 'three'
import type { AudioEngine } from './audio'
import { buildPlayerCar, type PlayerCar } from './cars'
import { ChaseCamera } from './chaseCamera'
import { computeStats, rewardFor, scoreFor, starsFor, type CarDef, type CarStats, type TrackDef } from './data'
import { Particles, SpeedStreaks } from './effects'
import type { Input } from './input'
import { UsdcCoins } from './coins'
import { Pickups } from './pickups'
import {
  createPlayer,
  laneCenter,
  stepPlayer,
  type Controls,
  type PlayerState,
} from './physics'
import { makeSoftDot } from './textures'
import { Traffic } from './traffic'
import { makePoint } from './track'
import type { EngineEvents, HudState, RacePhase, RaceResult, Settings, Toast, Upgrades } from './types'
import type { World } from './world'

export type SessionMode = 'attract' | 'race'

export interface SessionDeps {
  audio: AudioEngine
  input: Input
  events: EngineEvents
  getSettings: () => Settings
  getBest: (track: TrackDef) => number | null
}

const pt = makePoint()
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export class RaceSession {
  readonly track: TrackDef
  readonly traffic: Traffic
  readonly pickups: Pickups
  readonly coins: UsdcCoins
  phase: RacePhase = 'idle'
  mode: SessionMode = 'attract'

  private player: PlayerState
  private car: PlayerCar | null = null
  private carDef: CarDef | null = null
  private stats: CarStats = { topSpeed: 62, accel: 22, handling: 11, nitroCap: 100 }
  private color = '#2f6bff'
  private chase = new ChaseCamera()
  private smoke: Particles
  private flame: Particles
  private streaks = new SpeedStreaks(44)
  private dotTex = makeSoftDot()

  private timeLeft = 0
  private elapsed = 0
  private nextCp = 0
  private cdTimer = 0
  private goTimer = 0
  private lastCount = -1
  private pausedFrom: RacePhase = 'racing'
  private endTimer = -1
  private pendingResult: RaceResult | null = null
  private toast: Toast | null = null
  private toastId = 0
  private hudTimer = 0
  private clock = 0
  private pickupsGot = 0
  private coinsGot = 0
  private coinCombo = 0
  private coinGain = 1
  private lastCoinAt = -10
  private nearMisses = 0
  private braking = false
  private autoNitroT = 0
  private brakePitch = 0
  private brakeLit = false
  private headlight: THREE.SpotLight | null = null
  private camS = 0
  private camD = 0
  private hintIndex = 0
  private sparkQueue = 0

  private anchor = new THREE.Vector3()
  private camPos = new THREE.Vector3()
  private lookAt = new THREE.Vector3()
  private tmpA = new THREE.Vector3()
  private tmpB = new THREE.Vector3()
  private tmpC = new THREE.Color()
  private fwd = new THREE.Vector3()

  constructor(
    readonly world: World,
    private deps: SessionDeps,
  ) {
    this.track = world.track
    this.player = createPlayer(100)
    this.traffic = new Traffic(world.scene, this.track, world.path, this.track.trafficCount)
    this.pickups = new Pickups(world.scene, this.track, world.path, this.traffic.obstacleSpots)
    this.coins = new UsdcCoins(world.scene, this.track, world.path, [...this.pickups.spots, ...this.traffic.obstacleSpots])
    if (this.track.night) {
      this.headlight = new THREE.SpotLight('#fff3d6', 140, 120, 0.55, 0.65, 1.2)
      world.scene.add(this.headlight, this.headlight.target)
    }
    this.smoke = new Particles(120, this.dotTex, false, 1.8, -0.4)
    this.flame = new Particles(160, this.dotTex, true, 2.5, 0)
    world.scene.add(this.smoke.points, this.flame.points, this.streaks.lines)
  }

  // ------------------------------------------------------------ setup

  setCar(def: CarDef, color: string, up: Upgrades) {
    this.carDef = def
    this.color = color
    this.stats = computeStats(def, up)
    if (this.car) {
      this.world.scene.remove(this.car.group)
      this.car.dispose()
    }
    this.car = buildPlayerCar(def, color)
    this.brakeLit = false
    this.world.scene.add(this.car.group)
    this.player.nitro = Math.min(this.player.nitro, this.stats.nitroCap)
    this.poseCar(0)
  }

  reset(mode: SessionMode) {
    this.mode = mode
    this.player = createPlayer(this.stats.nitroCap, mode === 'race' ? 0.4 : 0.8)
    if (mode === 'attract') {
      this.player.v = 42
      this.player.s = 30
    }
    this.traffic.reset(this.player.s)
    this.pickups.reset()
    this.coins.reset()
    this.coinsGot = 0
    this.coinCombo = 0
    this.smoke.clear()
    this.flame.clear()
    this.timeLeft = this.track.startTime
    this.elapsed = 0
    this.nextCp = 0
    this.cdTimer = 0
    this.goTimer = 0
    this.lastCount = -1
    this.endTimer = -1
    this.pendingResult = null
    this.toast = null
    this.pickupsGot = 0
    this.nearMisses = 0
    this.hudTimer = 0
    this.phase = mode === 'race' ? 'countdown' : 'racing'
    this.chase.snap()
    this.chase.shake = 0
    this.camS = this.player.s
    this.camD = this.player.d
    this.hintIndex = 0
    this.poseCar(0)
    if (mode === 'race') this.deps.audio.startEngine()
  }

  setPaused(paused: boolean) {
    if (paused && this.phase !== 'paused') {
      if (this.phase === 'racing' || this.phase === 'countdown') {
        this.pausedFrom = this.phase
        this.phase = 'paused'
        this.deps.audio.stopEngine()
      }
    } else if (!paused && this.phase === 'paused') {
      this.phase = this.pausedFrom
      this.deps.audio.startEngine()
    }
    this.publish(true)
  }

  stopAudio() {
    this.deps.audio.stopEngine()
  }

  dispose() {
    this.car?.dispose()
    this.traffic.dispose()
    this.pickups.dispose()
    this.coins.dispose()
    if (this.headlight) this.world.scene.remove(this.headlight, this.headlight.target)
    this.smoke.dispose()
    this.flame.dispose()
    this.streaks.dispose()
    this.dotTex.dispose()
  }

  // ------------------------------------------------------------ frame

  update(dt: number, camera: THREE.PerspectiveCamera, viewportHeight: number) {
    this.clock += dt
    this.camPos.copy(camera.position)
    const p = this.player
    const audio = this.deps.audio

    if (this.phase !== 'paused') {
      this.stepSimulation(dt)
    }

    this.poseCar(dt)
    if (this.phase !== 'paused' && this.phase !== 'countdown') {
      this.emitParticles(dt)
      if (this.sparkQueue > 0) {
        this.emitSparks(this.sparkQueue)
        this.sparkQueue = 0
      }
    }
    this.updateCamera(dt, camera)
    this.updateCoins(dt, camera)
    const scale = (viewportHeight * 0.5) / Math.tan((camera.fov * Math.PI) / 360)
    this.smoke.setScale(scale)
    this.flame.setScale(scale)
    this.smoke.update(dt)
    this.flame.update(dt)
    this.streaks.update(dt, camera, p.v, clamp((p.v - 42) / 40, 0, 0.5) + (p.boosting ? 0.6 : 0))

    // boost light and sound
    const light = this.world.boostLight
    const lightTarget = p.boosting ? 70 : 0
    light.intensity += (lightTarget - light.intensity) * Math.min(1, dt * 10)
    if (this.car) {
      this.car.group.localToWorld(this.tmpA.set(0, 1.2, 4))
      light.position.copy(this.tmpA)
      this.car.glow.visible = true
    }
    this.world.followCamera(camera, this.anchor.y)

    if (this.mode === 'race' && this.phase !== 'paused') {
      audio.startEngine()
      audio.updateEngine(clamp(p.v / (this.stats.topSpeed + 24), 0, 1), p.boosting, p.drifting)
    }

    this.hudTimer += dt
    if (this.mode === 'race' && this.hudTimer > 1 / 15) {
      this.hudTimer = 0
      this.publish(false)
    }

    if (this.endTimer >= 0) {
      this.endTimer -= dt
      if (this.endTimer < 0 && this.pendingResult) {
        const r = this.pendingResult
        this.pendingResult = null
        this.deps.events.onResult(r)
      }
    }
  }

  private blockers() {
    return this.traffic.cars.map((c) => ({ s: c.s, d: c.d, len: c.mesh.len, active: c.active }))
  }

  private updateCoins(dt: number, camera: THREE.PerspectiveCamera) {
    if (!this.car) return
    const live = this.phase !== 'paused'
    const collect = this.phase === 'racing'
    const got = this.coins.update(live ? dt : 0, this.player, this.car.group.position, camera.position, collect, this.blockers())
    if (got <= 0) return
    // sparkle where the coin was
    for (let i = 0; i < Math.min(8, 3 * got); i++) {
      this.tmpB.set((Math.random() - 0.5) * 3, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 3)
      this.flame.emit(this.coins.lastPos, this.tmpB, 0.3, 0.3, 0.05, this.tmpC.set('#8fa6ff'), 0.9)
    }
    if (this.mode !== 'race') return
    this.coinsGot += got
    this.coinGain = got
    this.coinCombo = this.clock - this.lastCoinAt < 1.4 ? this.coinCombo + got : 0
    this.lastCoinAt = this.clock
    this.deps.audio.sfx('coin', this.coinCombo)
    this.publish(true)
  }

  private controls(): Controls {
    const input = this.deps.input
    if (this.mode === 'attract') return this.autopilot()
    if (this.phase === 'finished') return { steer: 0, brake: true, nitro: false, throttle: false }
    if (this.phase === 'countdown') return { steer: 0, brake: false, nitro: false, throttle: false }
    return { steer: input.steer, brake: input.brake, nitro: input.nitro, throttle: true }
  }

  private autopilot(): Controls {
    const p = this.player
    const t = this.track
    let bestLane = 0
    let bestScore = -1
    let ownClear = 999
    for (let lane = 0; lane < t.lanes; lane++) {
      const cx = laneCenter(t, lane)
      const clear = this.traffic.laneClearance(cx, p.s, 220)
      const own = Math.abs(cx - p.d) < t.laneWidth / 2
      if (own) ownClear = clear
      const score = clear + (own ? 40 : 0)
      if (score > bestScore) {
        bestScore = score
        bestLane = lane
      }
    }
    const target = laneCenter(t, bestLane)
    const steer = clamp((target - p.d) * 0.4 - p.vd * 0.08, -1, 1)
    this.autoNitroT -= 1 / 60
    const brake = ownClear < 18 && p.v > 24
    if (this.autoNitroT < -6) this.autoNitroT = 3
    const nitro = this.autoNitroT > 0 && p.nitro > 20
    return { steer, brake, nitro, throttle: true }
  }

  private stepSimulation(dt: number) {
    const p = this.player
    const audio = this.deps.audio
    const settings = this.deps.getSettings()

    if (this.phase === 'countdown') {
      this.cdTimer += dt
      const count = 3 - Math.floor(this.cdTimer / 0.9)
      if (count !== this.lastCount && count > 0) {
        this.lastCount = count
        audio.sfx('beep')
      }
      if (this.cdTimer >= 2.7) {
        this.phase = 'racing'
        this.goTimer = 0.9
        this.lastCount = 0
        audio.sfx('go')
      }
      this.traffic.syncMeshes()
      return
    }

    if (this.goTimer > 0) this.goTimer -= dt

    const c = this.controls()
    this.braking = c.brake && p.v > 2
    const ev = stepPlayer(p, c, this.stats, this.track, this.world.path, dt)
    if (ev.boostStarted && this.mode === 'race') audio.sfx('nitro')
    if (ev.wallImpact > 0) this.onImpact(ev.wallImpact * 1.4, true, settings)

    const collide = this.mode === 'race' && this.phase === 'racing'
    const tev = this.traffic.update(dt, p, collide)
    this.traffic.syncMeshes()
    if (tev.hitStrength > 0) this.onImpact(tev.hitStrength, false, settings)
    if (tev.softHits > 0) {
      this.deps.audio.sfx('scrape')
      this.sparkQueue += 6
    }
    if (tev.nearMisses > 0 && this.mode === 'race') {
      this.nearMisses += tev.nearMisses
      p.nitro = Math.min(this.stats.nitroCap, p.nitro + 5 * tev.nearMisses)
      this.pushToast('Near miss +nitro', 'good')
      audio.sfx('nearmiss')
    }
    const got = this.pickups.update(dt, p, this.camPos)
    if (got > 0 && this.mode === 'race') {
      this.pickupsGot += got
      p.nitro = Math.min(this.stats.nitroCap, p.nitro + 25 * got)
      this.pushToast('Nitro +25', 'good')
      audio.sfx('pickup')
    }

    if (this.mode === 'attract') {
      if (p.s > this.track.length - 120) this.reset('attract')
      return
    }

    if (this.phase === 'racing') {
      this.runHints()
      this.elapsed += dt
      this.timeLeft -= dt
      const cp = this.track.checkpoints[this.nextCp]
      if (cp !== undefined && p.s >= cp) {
        this.nextCp++
        this.timeLeft += this.track.bonusTime
        this.pushToast(`Checkpoint +${this.track.bonusTime}s`, 'good')
        audio.sfx('checkpoint')
      }
      if (p.s >= this.track.length) this.finish(true)
      else if (this.timeLeft <= 0) {
        this.timeLeft = 0
        this.finish(false)
      }
    }
  }

  private onImpact(strength: number, wall: boolean, settings: Settings) {
    if (strength >= 8) this.chase.shake = Math.min(1.2, 0.25 + strength * 0.04)
    this.deps.audio.sfx(wall ? 'scrape' : 'crash')
    if (settings.vibration && 'vibrate' in navigator) navigator.vibrate?.(wall ? 25 : 70)
    this.sparkQueue += wall ? 8 : 16
  }

  private finish(won: boolean) {
    const p = this.player
    const t = this.track
    this.phase = 'finished'
    this.deps.audio.sfx(won ? 'finish' : 'lose')
    const progress = clamp(p.s / t.length, 0, 1)
    const time = this.elapsed
    const stars = won ? starsFor(t, time) : 0
    const best = this.deps.getBest(t)
    const isBest = won && (best === null || time < best)
    this.pendingResult = {
      won,
      track: t.id,
      time,
      progress,
      distance: Math.min(p.s, t.length),
      stars,
      coins: rewardFor(t, won, stars, progress, this.pickupsGot, this.coinsGot),
      isBest,
      bestTime: isBest ? time : best,
      topSpeed: p.topSpeed,
      pickups: this.pickupsGot,
      nearMisses: this.nearMisses,
      usdcCoins: this.coinsGot,
      usdcTotal: this.coins.total,
      level: t.level,
      score: scoreFor(t, won, time, stars, this.coinsGot),
    }
    this.endTimer = won ? 1.4 : 1.1
    this.publish(true)
  }

  /** Short tips on level 1 so new players learn the controls as they drive. */
  private runHints() {
    if (this.track.level !== 1) return
    const hints: [number, string][] = [
      [40, 'Drag the wheel left or right to steer'],
      [170, 'Drive through the USDC coins'],
      [520, 'Hold Nitro for a speed boost'],
      [1100, 'Brake and steer to drift'],
      [1700, 'Pass traffic closely for bonus nitro'],
    ]
    const h = hints[this.hintIndex]
    if (h && this.player.s >= h[0]) {
      this.hintIndex++
      this.pushToast(h[1], 'info')
    }
  }

  private pushToast(text: string, tone: Toast['tone']) {
    this.toast = { id: ++this.toastId, text, tone }
  }

  // ------------------------------------------------------------ visuals

  private poseCar(dt: number) {
    const car = this.car
    if (!car) return
    const p = this.player
    this.world.path.at(p.s, pt)
    car.group.position.set(pt.x + pt.rx * p.d, pt.y, pt.z + pt.rz * p.d)
    car.group.rotation.order = 'YXZ'
    car.group.rotation.set(Math.atan(pt.slope), pt.h + p.yaw, 0)
    const pitchTarget = this.braking ? -0.035 : p.boosting ? 0.03 : 0
    this.brakePitch += (pitchTarget - this.brakePitch) * Math.min(1, dt * 8)
    car.body.rotation.x = this.brakePitch
    car.body.rotation.z += (-p.steer * (0.025 + (p.v / 80) * 0.04) - car.body.rotation.z) * Math.min(1, dt * 8)
    car.spinners.forEach((w) => (w.rotation.x = -p.wheelSpin))
    car.steerers.forEach((w) => (w.rotation.y = -p.steer * 0.42))
    if (this.braking !== this.brakeLit) {
      this.brakeLit = this.braking
      car.setBraking(this.braking)
    }
    car.glow.visible = true
    car.body.visible = p.hitCooldown <= 0.3 || Math.floor(this.clock * 20) % 2 === 0
    car.group.updateMatrixWorld(true)
    if (this.headlight) {
      car.group.localToWorld(this.tmpA.set(0, 1.0, -1.6))
      this.headlight.position.copy(this.tmpA)
      car.group.localToWorld(this.tmpB.set(0, 0.2, -30))
      this.headlight.target.position.copy(this.tmpB)
      this.headlight.target.updateMatrixWorld()
    }
  }

  private updateCamera(dt: number, camera: THREE.PerspectiveCamera) {
    const p = this.player
    const path = this.world.path
    // follow the car through a smoothed distance and lateral offset so collisions never jolt the view
    if (this.phase !== 'paused') {
      this.camS += p.v * dt
      this.camS += (p.s - this.camS) * (1 - Math.exp(-9 * dt))
      this.camD += (p.d - this.camD) * (1 - Math.exp(-7 * dt))
    }
    path.at(this.camS, pt)
    this.anchor.set(pt.x + pt.rx * this.camD * 0.8, pt.y + 0.6, pt.z + pt.rz * this.camD * 0.8)
    path.at(this.camS + 16, pt)
    this.lookAt.set(pt.x + pt.rx * this.camD * 0.55, pt.y + 1.4, pt.z + pt.rz * this.camD * 0.55)
    path.at(this.camS, pt)
    const speed01 = clamp(p.v / (this.stats.topSpeed + 24), 0, 1)
    this.chase.update(dt, camera, this.anchor, this.lookAt, pt.h + p.yaw * 0.2, speed01, p.boosting, camera.aspect)
  }

  private emitSparks(n: number) {
    if (!this.car) return
    this.fwd.set(0, 0, -1).applyQuaternion(this.car.group.quaternion)
    this.car.group.localToWorld(this.tmpA.set(this.player.d >= 0 ? 0.9 : -0.9, 0.4, 0))
    for (let i = 0; i < n; i++) {
      this.tmpB.set(
        this.fwd.x * this.player.v * 0.5 + (Math.random() - 0.5) * 8,
        Math.random() * 5,
        this.fwd.z * this.player.v * 0.5 + (Math.random() - 0.5) * 8,
      )
      this.flame.emit(this.tmpA, this.tmpB, 0.35, 0.5, 0.15, this.tmpC.set('#ffb347'), 1)
    }
  }

  private emitParticles(dt: number) {
    const car = this.car
    const p = this.player
    if (!car) return
    this.fwd.set(0, 0, -1).applyQuaternion(car.group.quaternion)
    const vx = this.fwd.x * p.v
    const vz = this.fwd.z * p.v

    if (p.boosting) {
      for (const ex of car.exhaust) {
        for (let i = 0; i < 2; i++) {
          car.group.localToWorld(this.tmpA.copy(ex))
          this.tmpB.set(
            vx * 0.78 + (Math.random() - 0.5) * 1.2,
            (Math.random() - 0.5) * 0.8,
            vz * 0.78 + (Math.random() - 0.5) * 1.2,
          )
          const hot = Math.random() < 0.45
          this.flame.emit(this.tmpA, this.tmpB, 0.32, hot ? 0.7 : 1.1, 0.2, this.tmpC.set(hot ? '#bfe6ff' : '#3d8bff'), 0.95)
        }
      }
    }
    if ((p.drifting || (p.sliding && p.driftAmt > 0.25)) && p.v > 20 && Math.random() < dt * (p.drifting ? 90 : 40)) {
      for (const x of [-0.92, 0.92]) {
        car.group.localToWorld(this.tmpA.set(x, 0.15, 1.35))
        this.tmpB.set(vx * 0.5 + (Math.random() - 0.5) * 2, 0.8 + Math.random(), vz * 0.5 + (Math.random() - 0.5) * 2)
        this.smoke.emit(this.tmpA, this.tmpB, 0.8, 0.5, 1.8, this.tmpC.set('#e9edf3'), 0.4)
      }
      if (Math.random() < 0.35) {
        car.group.localToWorld(this.tmpA.set(Math.random() < 0.5 ? -0.9 : 0.9, 0.1, 1.3))
        this.tmpB.set(vx * 0.3 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, vz * 0.3 + (Math.random() - 0.5) * 3)
        this.flame.emit(this.tmpA, this.tmpB, 0.3, 0.35, 0.1, this.tmpC.set('#ffb347'), 1)
      }
    }
  }

  // ------------------------------------------------------------ hud

  private publish(force: boolean) {
    if (this.mode !== 'race' && !force) return
    const p = this.player
    const t = this.track
    const countdown =
      this.phase === 'countdown' ? Math.max(1, 3 - Math.floor(this.cdTimer / 0.9)) : this.goTimer > 0 ? 0 : -1
    const hud: HudState = {
      phase: this.phase,
      speed: p.v,
      topSpeed: this.stats.topSpeed,
      timeLeft: Math.max(0, this.timeLeft),
      elapsed: this.elapsed,
      progress: clamp(p.s / t.length, 0, 1),
      distance: Math.max(0, Math.min(p.s, t.length)),
      totalDistance: t.length,
      checkpoints: t.checkpoints.map((c) => c / t.length),
      checkpointsPassed: this.nextCp,
      nitro: clamp(p.nitro / this.stats.nitroCap, 0, 1),
      boosting: p.boosting,
      drifting: p.drifting,
      countdown,
      toast: this.toast,
      lowTime: this.phase === 'racing' && this.timeLeft < 10,
      coins: this.coinsGot,
      coinGain: this.coinGain,
      coinsTotal: this.coins.total,
      steer: p.steer,
      level: t.level,
    }
    this.deps.events.onHud(hud)
  }

  get currentPhase() {
    return this.phase
  }
}
