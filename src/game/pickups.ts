import * as THREE from 'three'
import type { TrackDef } from './data'
import { laneCenter, type PlayerState } from './physics'
import { makePickup } from './props'
import { makePoint, mulberry32, type TrackPath } from './track'

interface Pickup {
  s: number
  d: number
  mesh: THREE.Group
  taken: boolean
}

const pt = makePoint()

/** Nitro canisters placed along the road in short lines. Deterministic per track. */
export class Pickups {
  private items: Pickup[] = []
  private time = 0

  constructor(
    private parent: THREE.Object3D,
    private track: TrackDef,
    private path: TrackPath,
    avoid: { s: number; d: number }[] = [],
  ) {
    const rng = mulberry32(track.seed * 13 + 3)
    let s = 220
    while (s < track.length - 150) {
      const lane = Math.floor(rng() * track.lanes)
      const count = 2 + Math.floor(rng() * 3)
      const drift = rng() < 0.4 ? (rng() < 0.5 ? 1 : -1) : 0
      let l = lane
      for (let i = 0; i < count; i++) {
        const mesh = makePickup()
        parent.add(mesh)
        const d = laneCenter(track, Math.min(track.lanes - 1, Math.max(0, l)))
        if (avoid.some((a) => Math.abs(a.s - (s + i * 14)) < 10 && Math.abs(a.d - d) < 3)) continue
        this.items.push({ s: s + i * 14, d, mesh, taken: false })
        if (drift !== 0 && i % 2 === 1) l += drift
      }
      s += 160 + rng() * 150
    }
    this.sync()
  }

  get spots(): { s: number; d: number }[] {
    return this.items.map((i) => ({ s: i.s, d: i.d }))
  }

  reset() {
    this.items.forEach((i) => (i.taken = false))
    this.sync()
  }

  /** Returns how many canisters were collected this frame. */
  update(dt: number, p: PlayerState, camPos: THREE.Vector3): number {
    this.time += dt
    let got = 0
    for (const it of this.items) {
      if (it.taken) continue
      if (Math.abs(it.s - p.s) < 3 && Math.abs(it.d - p.d) < 1.7) {
        it.taken = true
        it.mesh.visible = false
        got++
        continue
      }
      if (Math.abs(it.s - p.s) < 320) {
        it.mesh.visible = true
        // smaller than the car, shrinks near the camera, never grows
        const dx = it.mesh.position.x - camPos.x
        const dz = it.mesh.position.z - camPos.z
        const dist = Math.sqrt(dx * dx + dz * dz)
        it.mesh.scale.setScalar(0.62 * Math.min(1, Math.max(0.35, (dist - 9) / 9)))
        it.mesh.rotation.y = this.time * 2.4
        it.mesh.position.y = this.baseY(it) + 1.1 + Math.sin(this.time * 3 + it.s) * 0.18
      } else it.mesh.visible = false
    }
    return got
  }

  private baseY(it: Pickup) {
    this.path.at(it.s, pt)
    return pt.y
  }

  private sync() {
    for (const it of this.items) {
      this.path.at(it.s, pt)
      it.mesh.position.set(pt.x + pt.rx * it.d, pt.y + 1.1, pt.z + pt.rz * it.d)
      it.mesh.visible = !it.taken
    }
  }

  dispose() {
    for (const it of this.items) this.parent.remove(it.mesh)
  }
}
