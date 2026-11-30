import * as THREE from 'three'
import { buildTrafficCar, type TrafficKind, type TrafficMesh } from './cars'
import type { TrackDef } from './data'
import { CAR_LEN, CAR_WIDTH, laneCenter, roadHalfWidth, type PlayerState } from './physics'
import { makePoint, mulberry32, type TrackPath } from './track'

const PAINT = ['#d7dbe3', '#2b2f3a', '#9aa3b2', '#c0392b', '#2d6cdf', '#e8b730', '#3aa57a', '#7a4fd1', '#f08a3c']

interface TrafficCar {
  mesh: TrafficMesh
  kind: TrafficKind
  s: number
  d: number
  v: number
  lane: number
  active: boolean
  collided: boolean
  prevDs: number
  wobble: number
}

export interface TrafficEvents {
  hitStrength: number // 0 when no new hit this frame
  nearMisses: number
}

const pt = makePoint()

export class Traffic {
  readonly cars: TrafficCar[] = []
  private rng: () => number
  private slope = new THREE.Euler(0, 0, 0, 'YXZ')

  constructor(
    private parent: THREE.Object3D,
    private track: TrackDef,
    private path: TrackPath,
    count: number,
  ) {
    this.rng = mulberry32(track.seed * 31 + 5)
    for (let i = 0; i < count; i++) {
      const r = this.rng()
      const kind: TrafficKind = r < 0.68 ? 'sedan' : r < 0.88 ? 'van' : 'truck'
      const color = PAINT[Math.floor(this.rng() * PAINT.length)]
      const mesh = buildTrafficCar(kind, color)
      parent.add(mesh.group)
      this.cars.push({
        mesh,
        kind,
        s: 0,
        d: 0,
        v: 0,
        lane: 0,
        active: false,
        collided: false,
        prevDs: 1,
        wobble: this.rng() * 6,
      })
    }
  }

  private place(c: TrafficCar, sMin: number, sMax: number) {
    const t = this.track
    for (let attempt = 0; attempt < 10; attempt++) {
      const s = sMin + this.rng() * (sMax - sMin)
      const lane = Math.floor(this.rng() * t.lanes)
      const clear = this.cars.every((o) => o === c || !o.active || o.lane !== lane || Math.abs(o.s - s) > 26)
      if (!clear && attempt < 9) continue
      if (s > t.length - 40) break
      const [lo, hi] = t.trafficSpeed
      const laneBias = 1 - lane / Math.max(1, t.lanes - 1)
      let v = lo + (hi - lo) * (0.2 + 0.8 * laneBias) * (0.75 + this.rng() * 0.25)
      if (c.kind === 'truck') v = Math.min(v, lo * 0.9 + 2)
      c.s = s
      c.lane = lane
      c.d = laneCenter(t, lane)
      c.v = v
      c.active = true
      c.collided = false
      c.prevDs = 1
      c.mesh.group.visible = true
      return
    }
    c.active = false
    c.mesh.group.visible = false
  }

  reset(playerS: number) {
    this.cars.forEach((c) => (c.active = false))
    this.cars.forEach((c, i) => {
      const base = playerS + 130 + i * 30
      this.place(c, base, base + 14)
    })
    this.syncMeshes()
  }

  update(dt: number, p: PlayerState, collide: boolean): TrafficEvents {
    const ev: TrafficEvents = { hitStrength: 0, nearMisses: 0 }
    for (const c of this.cars) {
      if (!c.active) {
        if (c.s < p.s + 100 && this.track.length - p.s > 700) this.place(c, p.s + 220, p.s + 560)
        continue
      }
      c.s += c.v * dt
      c.wobble += dt
      // never drive through the car in front
      for (const o of this.cars) {
        if (o === c || !o.active || o.lane !== c.lane) continue
        const gap = o.s - c.s
        if (gap > 0 && gap < (c.mesh.len + o.mesh.len) / 2 + 7) c.v = Math.min(c.v, o.v)
      }
      if (c.s < p.s - 70) {
        if (this.track.length - p.s > 700) this.place(c, p.s + 230, p.s + 560)
        else {
          c.active = false
          c.mesh.group.visible = false
        }
        continue
      }
      if (!collide) continue

      const ds = c.s - p.s
      const dd = p.d - c.d
      const halfLen = (CAR_LEN + c.mesh.len) / 2 - 0.15
      const halfW = (CAR_WIDTH + c.mesh.width) / 2 - 0.1
      if (Math.abs(ds) < halfLen && Math.abs(dd) < halfW) {
        const overlapS = halfLen - Math.abs(ds)
        const overlapD = halfW - Math.abs(dd)
        const fresh = p.hitCooldown <= 0
        if (overlapS < overlapD * 2.2) {
          const rel = Math.max(0, p.v - c.v)
          if (ds > 0) {
            p.s = c.s - halfLen
            if (fresh) p.v = Math.min(p.v, c.v * 0.72)
            else p.v = Math.min(p.v, c.v)
          } else {
            p.s = c.s + halfLen
            p.v = Math.max(p.v, c.v + 2)
          }
          if (fresh) ev.hitStrength = Math.max(ev.hitStrength, Math.max(rel, 6))
        } else {
          const side = dd >= 0 ? 1 : -1
          p.d += side * overlapD
          p.vd = side * 3.5
          if (fresh) {
            p.v *= 0.9
            ev.hitStrength = Math.max(ev.hitStrength, 5)
          }
        }
        if (fresh) p.hitCooldown = 0.7
        c.collided = true
      } else if (!c.collided && c.prevDs > 0 && ds <= 0 && Math.abs(dd) < halfW + 0.9 && Math.abs(ds) < 8) {
        ev.nearMisses++
        c.collided = true
      }
      c.prevDs = ds
    }
    return ev
  }

  syncMeshes() {
    for (const c of this.cars) {
      if (!c.active) continue
      this.path.at(c.s, pt)
      const g = c.mesh.group
      const d = c.d + Math.sin(c.wobble * 0.7) * 0.06
      g.position.set(pt.x + pt.rx * d, pt.y, pt.z + pt.rz * d)
      this.slope.set(Math.atan(pt.slope), pt.h, 0)
      g.rotation.copy(this.slope)
    }
  }

  dispose() {
    for (const c of this.cars) this.parent.remove(c.mesh.group)
  }

  get halfRoad() {
    return roadHalfWidth(this.track)
  }
}
