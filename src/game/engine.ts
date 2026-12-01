import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { AudioEngine } from './audio'
import { setCarEnvironment } from './cars'
import { getCar, TRACKS } from './data'
import { GarageScene } from './garageScene'
import { Gyro } from './gyro'
import { Input } from './input'
import { RaceSession } from './session'
import { createWorld, yieldFrame } from './world'
import type { CarId, EngineEvents, GyroStatus, Quality, Settings, TrackId, Upgrades } from './types'

export interface Loadout {
  carId: CarId
  color: string
  upgrades: Upgrades
}

const MENU_LEVEL: TrackId = 'level3'

type Mode = 'menu' | 'garage' | 'race'
type Progress = (p: number, label: string) => void

interface CachedSession {
  session: RaceSession
  quality: Quality
  loadoutVersion: number
}

/** Owns the renderer, the render loop and every scene. React talks to this class only. */
export class Engine {
  readonly input = new Input()
  readonly audio = new AudioEngine()
  readonly gyro = new Gyro()
  private renderer: THREE.WebGLRenderer
  private camera = new THREE.PerspectiveCamera(60, 1, 0.4, 1500)
  private garage: GarageScene
  private sessions = new Map<TrackId, CachedSession>()
  private active: TrackId = MENU_LEVEL
  private mode: Mode = 'menu'
  private raf = 0
  private last = 0
  private width = 1
  private height = 1
  private settings: Settings
  private loadout: Loadout
  private loadoutVersion = 0
  private bestTimes: Partial<Record<TrackId, number>> = {}
  private disposed = false
  private building = false
  private frameAvg = 16
  private slowFor = 0
  private fastFor = 0
  private dprScale = 1

  constructor(
    private canvas: HTMLCanvasElement,
    private events: EngineEvents,
    settings: Settings,
    loadout: Loadout,
    bestTimes: Partial<Record<TrackId, number>>,
  ) {
    this.settings = settings
    this.loadout = loadout
    this.bestTimes = bestTimes
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.applyPixelRatio()
    this.renderer.setClearColor('#0b1530')

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    setCarEnvironment(env)
    pmrem.dispose()

    this.garage = new GarageScene()
    this.gyro.onStatus = (st) => this.events.onGyro(st)
    this.applyGyroSettings()
    this.input.attach()
    this.audio.setEnabled(settings.sound)
    this.input.onPauseKey = () => {
      const phase = this.session()?.phase
      if (this.mode !== 'race') return
      if (phase === 'paused') this.resume()
      else if (phase === 'racing' || phase === 'countdown') this.pause()
    }
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  // ---------------------------------------------------------------- lifecycle

  async init(onProgress: Progress) {
    onProgress(0.05, 'Starting engine')
    await yieldFrame()
    this.garage.setCar(getCar(this.loadout.carId), this.loadout.color)
    onProgress(0.15, 'Building the showroom')
    await yieldFrame()
    await this.ensureSession(MENU_LEVEL, (p) => onProgress(0.15 + p * 0.85, 'Building the road'))
    if (this.disposed) return
    this.showMenu()
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.input.detach()
    this.gyro.disable()
    this.audio.stopEngine()
    this.sessions.forEach((c) => {
      c.session.dispose()
      c.session.world.dispose()
    })
    this.sessions.clear()
    this.garage.dispose()
    this.renderer.dispose()
  }

  private onVisibility = () => {
    if (document.hidden && this.mode === 'race') this.pause()
  }

  // ---------------------------------------------------------------- config

  setSettings(s: Settings) {
    const qualityChanged = s.quality !== this.settings.quality
    this.settings = s
    this.audio.setEnabled(s.sound)
    this.applyGyroSettings()
    if (qualityChanged) this.applyPixelRatio()
  }

  private applyGyroSettings() {
    this.gyro.sensitivity = this.settings.tiltSensitivity
    this.gyro.neutral = this.settings.tiltNeutral
    this.gyro.deadzone = this.settings.tiltDeadzone
    this.gyro.invert = this.settings.tiltInvert
  }

  /** Ask for motion access. Call directly from a tap handler. */
  enableTilt(): Promise<GyroStatus> {
    return this.gyro.enable()
  }

  /** Use the current phone position as the neutral steering position. */
  calibrateTilt(): number | null {
    return this.gyro.calibrate()
  }

  getTilt(): { angle: number; steer: number } {
    return { angle: this.gyro.angle, steer: this.gyro.steer }
  }

  setBestTimes(b: Partial<Record<TrackId, number>>) {
    this.bestTimes = b
  }

  setLoadout(l: Loadout) {
    const u = this.loadout.upgrades
    if (
      l.carId === this.loadout.carId &&
      l.color === this.loadout.color &&
      (Object.keys(l.upgrades) as (keyof Upgrades)[]).every((k) => l.upgrades[k] === u[k])
    )
      return
    const carChanged = l.carId !== this.loadout.carId
    const colorChanged = l.color !== this.loadout.color
    this.loadout = l
    this.loadoutVersion++
    if (carChanged) this.garage.setCar(getCar(l.carId), l.color)
    else if (colorChanged) this.garage.setColor(l.color)
    const cached = this.sessions.get(this.active)
    if (cached && this.mode !== 'race') this.applyLoadout(cached)
  }

  private applyLoadout(c: CachedSession) {
    c.session.setCar(getCar(this.loadout.carId), this.loadout.color, this.loadout.upgrades)
    c.loadoutVersion = this.loadoutVersion
  }

  private applyPixelRatio() {
    const dpr = window.devicePixelRatio || 1
    const ratio = (this.settings.quality === 'low' ? Math.min(1, dpr) : Math.min(dpr, 1.75)) * this.dprScale
    this.renderer.setPixelRatio(Math.max(0.6, ratio))
    this.renderer.setSize(this.width, this.height, false)
  }

  resize(w: number, h: number) {
    this.width = Math.max(1, Math.floor(w))
    this.height = Math.max(1, Math.floor(h))
    this.renderer.setSize(this.width, this.height, false)
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
  }

  // ---------------------------------------------------------------- scenes

  private session(): RaceSession | null {
    return this.sessions.get(this.active)?.session ?? null
  }

  private async ensureSession(id: TrackId, onProgress: (p: number) => void) {
    const quality = this.settings.quality
    const cached = this.sessions.get(id)
    if (cached && cached.quality === quality) {
      onProgress(1)
      return cached
    }
    if (cached) {
      cached.session.dispose()
      cached.session.world.dispose()
      this.sessions.delete(id)
    }
    this.building = true
    try {
      const world = await createWorld(TRACKS[id], quality, onProgress)
      const session = new RaceSession(world, {
        audio: this.audio,
        input: this.input,
        events: this.events,
        getSettings: () => this.settings,
        getBest: (t) => this.bestTimes[t.id] ?? null,
      })
      const entry: CachedSession = { session, quality, loadoutVersion: -1 }
      this.sessions.set(id, entry)
      // keep memory low on phones: only the menu backdrop and the level being played stay loaded
      for (const [other, cached] of this.sessions) {
        if (other !== id && other !== MENU_LEVEL) {
          cached.session.dispose()
          cached.session.world.dispose()
          this.sessions.delete(other)
        }
      }
      return entry
    } finally {
      this.building = false
    }
  }

  showMenu() {
    this.mode = 'menu'
    this.audio.stopEngine()
    const c = this.sessions.get(MENU_LEVEL)
    if (!c) return
    this.active = MENU_LEVEL
    this.applyLoadout(c)
    c.session.reset('attract')
  }

  showGarage() {
    this.mode = 'garage'
    this.audio.stopEngine()
  }

  async startRace(id: TrackId, onProgress: Progress) {
    onProgress(0.02, 'Loading track')
    const entry = await this.ensureSession(id, (p) => onProgress(0.05 + p * 0.95, 'Building the road'))
    this.input.releaseAll()
    this.active = id
    this.applyLoadout(entry)
    this.mode = 'race'
    entry.session.reset('race')
    this.audio.unlock()
    onProgress(1, 'Ready')
  }

  restart() {
    const s = this.session()
    if (!s) return
    this.input.releaseAll()
    s.reset('race')
  }

  pause() {
    this.input.releaseAll()
    this.session()?.setPaused(true)
  }

  resume() {
    this.session()?.setPaused(false)
  }

  quitToMenu() {
    this.session()?.stopAudio()
    this.input.releaseAll()
    this.showMenu()
  }

  get isBuilding() {
    return this.building
  }

  // ---------------------------------------------------------------- loop

  /** Lower the render resolution when frames run long, raise it again when there is headroom. */
  private adaptResolution(rawMs: number, dt: number) {
    if (rawMs > 200) return // tab was in the background
    this.frameAvg += (rawMs - this.frameAvg) * 0.05
    if (this.frameAvg > 21 && this.dprScale > 0.65) {
      this.slowFor += dt
      this.fastFor = 0
      if (this.slowFor > 1.2) {
        this.slowFor = 0
        this.dprScale = Math.max(0.65, this.dprScale - 0.12)
        this.applyPixelRatio()
      }
    } else if (this.frameAvg < 15.5 && this.dprScale < 1) {
      this.fastFor += dt
      this.slowFor = 0
      if (this.fastFor > 5) {
        this.fastFor = 0
        this.dprScale = Math.min(1, this.dprScale + 0.08)
        this.applyPixelRatio()
      }
    } else {
      this.slowFor = 0
      this.fastFor = 0
    }
  }

  private frame = (t: number) => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.frame)
    const raw = t - this.last
    const dt = Math.min(0.05, Math.max(0.0005, raw / 1000))
    this.last = t
    this.adaptResolution(raw, dt)
    this.input.analog = this.settings.steering === 'tilt' ? this.gyro.steer : 0
    if (this.mode === 'garage') {
      this.garage.update(dt, this.width, this.height)
      this.renderer.render(this.garage.scene, this.garage.camera)
      return
    }
    const s = this.session()
    if (!s) return
    s.update(dt, this.camera, this.height * this.renderer.getPixelRatio())
    this.renderer.render(s.world.scene, this.camera)
  }
}
