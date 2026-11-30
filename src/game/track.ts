import type { TrackDef } from './data'

export interface PathPoint {
  x: number
  y: number
  z: number
  h: number // heading (rad). forward = (-sin h, -cos h)
  k: number // curvature dh/ds
  slope: number // dy/ds
  fx: number
  fz: number
  rx: number
  rz: number
}

export const PATH_STEP = 2

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Pre-integrated centre line of a track. Everything in the game is placed with track coordinates (s, d). */
export class TrackPath {
  readonly count: number
  readonly x: Float32Array
  readonly y: Float32Array
  readonly z: Float32Array
  readonly h: Float32Array
  readonly k: Float32Array
  readonly maxS: number

  constructor(def: TrackDef, runout = 600) {
    const total = def.length + runout
    this.count = Math.ceil(total / PATH_STEP) + 2
    this.maxS = (this.count - 1) * PATH_STEP
    this.x = new Float32Array(this.count)
    this.y = new Float32Array(this.count)
    this.z = new Float32Array(this.count)
    this.h = new Float32Array(this.count)
    this.k = new Float32Array(this.count)

    for (let i = 0; i < this.count; i++) {
      const s = i * PATH_STEP
      const env = smooth(0, 320, s) * smooth(0, 300, def.length + 250 - s)
      let h = 0
      for (const c of def.headings) h += c.amp * Math.sin(s / c.scale + c.phase)
      this.h[i] = h * env
      let y = 0
      for (const c of def.hills) y += c.amp * (Math.sin(s / c.scale + c.phase) - Math.sin(c.phase))
      this.y[i] = y * smooth(0, 280, s)
    }
    for (let i = 1; i < this.count; i++) {
      const h = this.h[i - 1]
      this.x[i] = this.x[i - 1] - Math.sin(h) * PATH_STEP
      this.z[i] = this.z[i - 1] - Math.cos(h) * PATH_STEP
    }
    for (let i = 0; i < this.count; i++) {
      const a = Math.max(0, i - 1)
      const b = Math.min(this.count - 1, i + 1)
      this.k[i] = (this.h[b] - this.h[a]) / ((b - a) * PATH_STEP)
    }
  }

  /** Sample the path at distance s (clamped). */
  at(s: number, out: PathPoint): PathPoint {
    const f = Math.min(Math.max(s, 0), this.maxS - 0.001) / PATH_STEP
    const i = Math.floor(f)
    const t = f - i
    const j = i + 1
    out.x = this.x[i] + (this.x[j] - this.x[i]) * t
    out.y = this.y[i] + (this.y[j] - this.y[i]) * t
    out.z = this.z[i] + (this.z[j] - this.z[i]) * t
    out.h = this.h[i] + (this.h[j] - this.h[i]) * t
    out.k = this.k[i] + (this.k[j] - this.k[i]) * t
    out.slope = (this.y[j] - this.y[i]) / PATH_STEP
    out.fx = -Math.sin(out.h)
    out.fz = -Math.cos(out.h)
    out.rx = Math.cos(out.h)
    out.rz = -Math.sin(out.h)
    return out
  }

  /** Index-based helpers for mesh generation. */
  rightX(i: number) {
    return Math.cos(this.h[i])
  }
  rightZ(i: number) {
    return -Math.sin(this.h[i])
  }
}

export function makePoint(): PathPoint {
  return { x: 0, y: 0, z: 0, h: 0, k: 0, slope: 0, fx: 0, fz: -1, rx: 1, rz: 0 }
}

/** Spatial hash over path samples: used to keep scenery from landing on other parts of the road. */
export class PathIndex {
  private cell = 60
  private map = new Map<string, number[]>()
  private px: number[] = []
  private pz: number[] = []

  constructor(path: TrackPath) {
    for (let i = 0; i < path.count; i += 5) {
      const idx = this.px.length
      this.px.push(path.x[i])
      this.pz.push(path.z[i])
      const key = this.key(path.x[i], path.z[i])
      const list = this.map.get(key)
      if (list) list.push(idx)
      else this.map.set(key, [idx])
    }
  }

  private key(x: number, z: number) {
    return `${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`
  }

  /** True when no path sample is closer than `r` metres. */
  isClear(x: number, z: number, r: number): boolean {
    const cx = Math.floor(x / this.cell)
    const cz = Math.floor(z / this.cell)
    const span = Math.ceil(r / this.cell)
    const r2 = r * r
    for (let a = -span; a <= span; a++) {
      for (let b = -span; b <= span; b++) {
        const list = this.map.get(`${cx + a},${cz + b}`)
        if (!list) continue
        for (const idx of list) {
          const dx = this.px[idx] - x
          const dz = this.pz[idx] - z
          if (dx * dx + dz * dz < r2) return false
        }
      }
    }
    return true
  }
}

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
