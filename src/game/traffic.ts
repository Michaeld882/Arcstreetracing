import * as THREE from 'three'
import {
  buildObstacle,
  buildTrafficCar,
  type ObstacleKind,
  type ObstacleMesh,
  type TrafficKind,
  type TrafficMesh,
} from './cars'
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
  cruise: number
  lane: number
  active: boolean
  collided: boolean
  prevDs: number
  wobble: number
}

interface Obstacle {
  mesh: ObstacleMesh
  kind: ObstacleKind
  s: number
  d: number
  lane: number
  hit: boolean
  prevDs: number
}

export interface TrafficEvents {
  hitStrength: number // 0 when no new hard hit this frame
  softHits: number // cones knocked over
  nearMisses: number
}

const pt = makePoint()
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export class Traffic {
  readonly cars: TrafficCar[] = []
  readonly obstacles: Obstacle[] = []
  readonly lastSoftPos = new THREE.Vector3()
  private rng: () => number
  private slope = new THREE.Euler(0, 0, 0, 'YXZ')
  private lastSide = 1

  constructor(
    private parent: THREE.Object3D,
    private track: TrackDef,
    private path: TrackPath,
    count: number,
  ) {
    this.rng = mulberry32(track.seed * 31 + 5)
    for (let i = 0; i < count; i++) {
      const r = this.rng()
      const heavy = track.level >= 6 ? 0.2 : 0.1
      const kind: TrafficKind = r < 0.65 ? 'sedan' : r < 1 - heavy ? 'van' : 'truck'
      const color = PAINT[Math.floor(this.rng() * PAINT.length)]
      const mesh = buildTrafficCar(kind, color)
      parent.add(mesh.group)
      this.cars.push({
        mesh,
        kind,
        s: 0,
        d: 0,
        v: 0,
        cruise: 0,
        lane: 0,
        active: false,
        collided: false,
        prevDs: 1,
        wobble: this.rng() * 6,
      })
    }
    this.buildObstacles()
  }

  /** Road works and broken-down cars. Spread over the course, one lane each, so a lane is always open. */
  private buildObstacles() {
    const t = this.track
    const n = t.obstacleCount
    if (n <= 0) return
    const span = t.length - 520
    for (let i = 0; i < n; i++) {
      const s = 300 + ((i + 0.15 + this.rng() * 0.7) * span) / n
      const lane = Math.floor(this.rng() * t.lanes)
      const r = this.rng()
      const kind: ObstacleKind = r < 0.5 ? 'cones' : r < 0.78 ? 'barrier' : 'broken'
      const mesh = buildObstacle(kind)
      this.parent.add(mesh.group)
      this.obstacles.push({ mesh, kind, s, d: laneCenter(t, lane), lane, hit: false, prevDs: 1 })
    }
    this.syncObstacles()
  }

  get obstacleSpots(): { s: number; d: number }[] {
    return this.obstacles.map((o) => ({ s: o.s, d: o.d }))
  }

  /** Free distance ahead of `s` in the lane around `d` (cars and obstacles). */
  laneClearance(d: number, s: number, look = 220): number {
    let best = look
    for (const c of this.cars) {
      if (!c.active || Math.abs(c.d - d) > 2.2) continue
      const gap = c.s - s - (c.mesh.len + CAR_LEN) / 2
      if (gap > -6 && gap < best) best = Math.max(0, gap)
    }
    for (const o of this.obstacles) {
      if (o.hit || Math.abs(o.d - d) > 2.2) continue
      const gap = o.s - s - (o.mesh.len + CAR_LEN) / 2
      if (gap > -6 && gap < best) best = Math.max(0, gap)
    }
    return best
  }

  private place(c: TrafficCar, sMin: number, sMax: number) {
    const t = this.track
    for (let attempt = 0; attempt < 10; attempt++) {
      const s = sMin + this.rng() * (sMax - sMin)
      const lane = Math.floor(this.rng() * t.lanes)
      const clear = this.cars.every((o) => o === c || !o.active || Math.abs(o.d - laneCenter(t, lane)) > 2.2 || Math.abs(o.s - s) > 26)
      const free = this.obstacles.every((o) => o.lane !== lane || Math.abs(o.s - s) > 40)
      if ((!clear || !free) && attempt < 9) continue
      if (s > t.length - 40) break
      const [lo, hi] = t.trafficSpeed
      const laneBias = 1 - lane / Math.max(1, t.lanes - 1)
      let v = lo + (hi - lo) * (0.2 + 0.8 * laneBias) * (0.75 + this.rng() * 0.25)
      if (c.kind === 'truck') v = Math.min(v, lo * 0.9 + 2)
      c.s = s
      c.lane = lane
      c.d = laneCenter(t, lane)
      c.v = v
      c.cruise = v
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
      const base = playerS + 130 + i * 28
      this.place(c, base, base + 14)
    })
    this.obstacles.forEach((o) => {
      o.hit = false
      o.prevDs = 1
      o.mesh.group.visible = true
    })
    this.syncMeshes()
  }

  /** Traffic keeps its distance from other cars and changes lane to avoid road works. */
  private drive(c: TrafficCar, dt: number) {
    const t = this.track
    let limit = c.cruise
    for (const o of this.cars) {
      if (o === c || !o.active || Math.abs(o.d - c.d) > 2.4) continue
      const gap = o.s - c.s
      if (gap > 0 && gap < (c.mesh.len + o.mesh.len) / 2 + 9) limit = Math.min(limit, o.v)
    }
    for (const ob of this.obstacles) {
      if (ob.hit || Math.abs(ob.d - c.d) > 2.4) continue
      const gap = ob.s - c.s
      if (gap > 0 && gap < 80) {
        // look for a free neighbouring lane and move over
        for (const l of [c.lane - 1, c.lane + 1]) {
          if (l < 0 || l >= t.lanes) continue
          const cx = laneCenter(t, l)
          if (this.laneClearance(cx, c.s - 14, 110) > 90 && this.laneClearance(cx, c.s - 30, 30) > 20) {
            c.lane = l
            break
          }
        }
        if (Math.abs(laneCenter(t, c.lane) - ob.d) < 2.4 && gap < 45) limit = Math.min(limit, 6)
      }
    }
    c.v += (limit - c.v) * Math.min(1, 2.2 * dt)
    const target = laneCenter(t, c.lane)
    c.d += clamp(target - c.d, -3.2 * dt, 3.2 * dt)
  }

  update(dt: number, p: PlayerState, collide: boolean): TrafficEvents {
    const ev: TrafficEvents = { hitStrength: 0, softHits: 0, nearMisses: 0 }
    const half = roadHalfWidth(this.track)
    for (const c of this.cars) {
      if (!c.active) {
        if (c.s < p.s + 100 && this.track.length - p.s > 700) this.place(c, p.s + 220, p.s + 560)
        continue
      }
      this.drive(c, dt)
      c.s += c.v * dt
      c.wobble += dt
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
        this.resolve(p, ds, dd, halfLen, halfW, c.v, half, ev)
        c.collided = true
      } else if (!c.collided && c.prevDs > 0 && ds <= 0 && Math.abs(dd) < halfW + 0.9 && Math.abs(ds) < 8) {
        ev.nearMisses++
        c.collided = true
      }
      c.prevDs = ds
    }

    if (collide) {
      for (const o of this.obstacles) {
        if (o.hit) continue
        const ds = o.s - p.s
        const dd = p.d - o.d
        const halfLen = (CAR_LEN + o.mesh.len) / 2 - 0.15
        const halfW = (CAR_WIDTH + o.mesh.width) / 2 - 0.1
        if (Math.abs(ds) < halfLen && Math.abs(dd) < halfW) {
          if (!o.mesh.hard) {
            // cones are knocked flying: small speed loss and nothing to get stuck on
            o.hit = true
            o.mesh.group.visible = false
            p.v *= 0.9
            ev.softHits++
            this.lastSoftPos.set(o.mesh.group.position.x, o.mesh.group.position.y + 0.6, o.mesh.group.position.z)
          } else {
            this.resolve(p, ds, dd, halfLen, halfW, 0, half, ev)
          }
        } else if (o.prevDs > 0 && ds <= 0 && o.mesh.hard && Math.abs(dd) < halfW + 0.9) {
          ev.nearMisses++
        }
        o.prevDs = ds
      }
    }
    return ev
  }

  /**
   * Contact response shared by cars and hard obstacles. The player is never teleported sideways:
   * a lateral push (kick) slides the car clear while forward speed is kept above a crawl,
   * so there is nothing to get trapped against.
   */
  private resolve(
    p: PlayerState,
    ds: number,
    dd: number,
    halfLen: number,
    halfW: number,
    otherV: number,
    half: number,
    ev: TrafficEvents,
  ) {
    const overlapS = halfLen - Math.abs(ds)
    const overlapD = halfW - Math.abs(dd)
    const fresh = p.hitCooldown <= 0
    // which way to slide: away from the other car, preferring the road centre
    let side = Math.abs(dd) > 0.25 ? (dd > 0 ? 1 : -1) : p.d > 0.5 ? -1 : p.d < -0.5 ? 1 : this.lastSide
    if (side * p.d > half - 1.4) side = -side
    this.lastSide = side

    if (overlapS < overlapD * 2.2) {
      const rel = Math.max(0, p.v - otherV)
      if (ds > 0) {
        // player is behind: hold position behind the other car and slide around it
        p.s = Math.min(p.s, p.s + (ds - halfLen))
        if (fresh) p.v = Math.min(p.v, Math.max(otherV * 0.8, p.v * 0.45))
        p.v = Math.max(Math.min(p.v, otherV + 6), Math.min(p.v, 8))
        p.kick = side * Math.max(Math.abs(p.kick), 7 + Math.min(rel, 20) * 0.1)
        if (p.vd * side < 0) p.vd *= 0.35 // steering into the other car does not hold you against it
      } else {
        p.s = Math.max(p.s, p.s + (ds + halfLen))
        p.v = Math.max(p.v, otherV + 2)
        p.kick = side * Math.max(Math.abs(p.kick), 3)
      }
      if (fresh) ev.hitStrength = Math.max(ev.hitStrength, Math.max(rel, 6))
    } else {
      p.d += side * Math.min(overlapD, 0.3) // ease out of the overlap, never jump
      p.kick = side * Math.max(Math.abs(p.kick), 4.5)
      if (fresh) {
        p.v *= 0.92
        ev.hitStrength = Math.max(ev.hitStrength, 5)
      }
    }
    if (fresh) p.hitCooldown = 0.7
  }

  syncObstacles() {
    for (const o of this.obstacles) {
      this.path.at(o.s, pt)
      const g = o.mesh.group
      g.position.set(pt.x + pt.rx * o.d, pt.y, pt.z + pt.rz * o.d)
      this.slope.set(Math.atan(pt.slope), pt.h, 0)
      g.rotation.copy(this.slope)
    }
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
    for (const o of this.obstacles) this.parent.remove(o.mesh.group)
  }
}
