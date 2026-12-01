import * as THREE from 'three'
import type { TrackDef } from './data'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { laneCenter, type PlayerState } from './physics'
import { makeSoftDot, makeUsdcCoin } from './textures'
import { makePoint, mulberry32, type TrackPath } from './track'

// A coin is about the size of a car wheel pair: small enough to never fill the screen.
const COIN_R = 0.5
const COIN_HEIGHT = 0.9 // centre height above the road
const ANIM_TIME = 0.3
const WINDOW = 260
const SPACING = 14 // metres between coins in a line
const MAX_CURVATURE = 0.0045 // no coins on sharp turns

export interface CoinBlocker {
  s: number
  d: number
  len: number
  active: boolean
}

const pt = makePoint()

/**
 * In-game USDC-style collectibles. Two InstancedMeshes (coin and glow) hold every coin on the road.
 * They are decorative collectibles with no monetary value.
 */
export class UsdcCoins {
  readonly total: number
  readonly lastPos = new THREE.Vector3()
  private coin: THREE.InstancedMesh
  private glow: THREE.InstancedMesh
  private px: Float32Array
  private py: Float32Array
  private pz: Float32Array
  private ps: Float32Array
  private pd: Float32Array
  private phase: Float32Array
  private ph: Float32Array // road heading at the coin, so the glow faces down the road
  private state: Uint8Array // 0 waiting, 1 collecting, 2 collected
  private anim: Float32Array
  private shown: Uint8Array
  private disposables: { dispose: () => void }[] = []
  private dummy = new THREE.Object3D()
  private hideMatrix = new THREE.Matrix4().makeScale(0, 0, 0)
  private time = 0
  private fromX: Float32Array
  private fromY: Float32Array
  private fromZ: Float32Array

  constructor(
    private parent: THREE.Object3D,
    track: TrackDef,
    path: TrackPath,
    avoid: { s: number; d: number }[],
  ) {
    const rng = mulberry32(track.seed * 7 + 11)
    const spots: { s: number; d: number }[] = []
    const plan = track.coinPlan
    let s = 110
    while (s < track.length - 120) {
      const shape = rng()
      const count = plan.size[0] + Math.floor(rng() * (plan.size[1] - plan.size[0] + 1))
      let lane = Math.floor(rng() * track.lanes)
      const dir = rng() < 0.5 ? 1 : -1
      for (let i = 0; i < count; i++) {
        // straight line, or a gentle sweep across lanes
        if (shape < plan.sweep && i > 0 && i % 2 === 0) {
          const next = lane + dir
          if (next >= 0 && next < track.lanes) lane = next
        }
        const cs = s + i * SPACING
        const d = laneCenter(track, lane)
        path.at(cs, pt)
        if (Math.abs(pt.k) > MAX_CURVATURE) continue
        if (avoid.some((a) => Math.abs(a.s - cs) < 9 && Math.abs(a.d - d) < 3)) continue
        spots.push({ s: cs, d })
      }
      s += plan.gap[0] + rng() * (plan.gap[1] - plan.gap[0]) + count * SPACING
    }
    this.total = spots.length
    const n = Math.max(1, spots.length)
    this.px = new Float32Array(n)
    this.py = new Float32Array(n)
    this.pz = new Float32Array(n)
    this.ps = new Float32Array(n)
    this.pd = new Float32Array(n)
    this.phase = new Float32Array(n)
    this.ph = new Float32Array(n)
    this.state = new Uint8Array(n)
    this.anim = new Float32Array(n)
    this.shown = new Uint8Array(n).fill(1)
    this.fromX = new Float32Array(n)
    this.fromY = new Float32Array(n)
    this.fromZ = new Float32Array(n)
    spots.forEach((sp, i) => {
      path.at(sp.s, pt)
      this.px[i] = pt.x + pt.rx * sp.d
      this.py[i] = pt.y + COIN_HEIGHT
      this.ph[i] = pt.h
      this.pz[i] = pt.z + pt.rz * sp.d
      this.ps[i] = sp.s
      this.pd[i] = sp.d
      this.phase[i] = rng() * 6.28
    })

    // coin body: rim plus two faces
    const rim = new THREE.CylinderGeometry(COIN_R, COIN_R, 0.18, 28, 1, true)
    rim.rotateX(Math.PI / 2)
    const front = new THREE.CircleGeometry(COIN_R, 28)
    front.translate(0, 0, 0.091)
    const back = new THREE.CircleGeometry(COIN_R, 28)
    back.rotateY(Math.PI)
    back.translate(0, 0, -0.091)
    const geo = mergeGeometries([rim, front, back], true)
    ;[rim, front, back].forEach((g) => g.dispose())
    const tex = makeUsdcCoin()
    const dot = makeSoftDot()
    const rimMat = new THREE.MeshBasicMaterial({ color: '#2b7fe0' })
    const faceMat = new THREE.MeshBasicMaterial({ map: tex })
    this.coin = new THREE.InstancedMesh(geo, [rimMat, faceMat, faceMat], n)
    this.coin.frustumCulled = false
    const glowGeo = new THREE.PlaneGeometry(1.9, 1.9)
    const glowMat = new THREE.MeshBasicMaterial({
      map: dot,
      color: '#7f8cff',
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.glow = new THREE.InstancedMesh(glowGeo, glowMat, n)
    this.glow.frustumCulled = false
    this.glow.renderOrder = 2
    parent.add(this.coin, this.glow)
    this.disposables.push(geo, tex, dot, rimMat, faceMat, glowGeo, glowMat)
    this.reset()
  }

  reset() {
    this.state.fill(0)
    this.anim.fill(0)
    this.shown.fill(1)
    this.time = 0
    for (let i = 0; i < this.total; i++) {
      this.coin.setMatrixAt(i, this.hideMatrix)
      this.glow.setMatrixAt(i, this.hideMatrix)
    }
    this.coin.instanceMatrix.needsUpdate = true
    this.glow.instanceMatrix.needsUpdate = true
  }

  /**
   * Advance animation and, when `collect` is set, pick up coins the car touches.
   * Returns how many were collected this frame (position of the last one in `lastPos`).
   *
   * Sizes never grow as the camera gets close: coins shrink slightly inside ~18 m of the camera
   * and are only enlarged (up to 2x) when far away so they stay readable at a distance.
   */
  update(
    dt: number,
    p: PlayerState,
    carPos: THREE.Vector3,
    camPos: THREE.Vector3,
    collect: boolean,
    blockers: CoinBlocker[],
  ): number {
    this.time += dt
    let got = 0
    const d = this.dummy
    for (let i = 0; i < this.total; i++) {
      const st = this.state[i]
      if (st === 2) continue
      const near = Math.abs(this.ps[i] - p.s) < WINDOW
      if (st === 0) {
        let hidden = !near
        if (!hidden) {
          // never show or collect a coin that a traffic car is driving over
          for (const b of blockers) {
            if (b.active && Math.abs(b.s - this.ps[i]) < b.len / 2 + 1 && Math.abs(b.d - this.pd[i]) < 1.9) {
              hidden = true
              break
            }
          }
        }
        if (hidden) {
          if (this.shown[i]) {
            this.coin.setMatrixAt(i, this.hideMatrix)
            this.glow.setMatrixAt(i, this.hideMatrix)
            this.shown[i] = 0
          }
          continue
        }
        if (collect && Math.abs(this.ps[i] - p.s) < 2.6 && Math.abs(this.pd[i] - p.d) < 1.5) {
          this.state[i] = 1
          this.anim[i] = 0
          this.fromX[i] = this.px[i]
          this.fromY[i] = this.py[i]
          this.fromZ[i] = this.pz[i]
          this.lastPos.set(this.px[i], this.py[i], this.pz[i])
          got++
        } else {
          this.shown[i] = 1
          const dx = this.px[i] - camPos.x
          const dy = this.py[i] - camPos.y
          const dz = this.pz[i] - camPos.z
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
          const near01 = Math.min(1, Math.max(0.3, (dist - 9) / 9))
          const far01 = 1 + Math.min(1, Math.max(0, (dist - 50) / 120))
          const sc = near01 * far01
          d.position.set(this.px[i], this.py[i] + Math.sin(this.time * 2 + this.phase[i]) * 0.05, this.pz[i])
          d.rotation.set(0, this.time * 2.4 + this.phase[i], 0)
          d.scale.setScalar(sc)
          d.updateMatrix()
          this.coin.setMatrixAt(i, d.matrix)
          // glow is a fixed plane facing down the road: it never turns to the camera or scales with it
          d.rotation.set(0, this.ph[i], 0)
          d.scale.setScalar(sc * (1 + Math.sin(this.time * 3 + this.phase[i]) * 0.08))
          d.updateMatrix()
          this.glow.setMatrixAt(i, d.matrix)
          continue
        }
      }
      // collecting: glide toward the car while spinning and shrinking away (never grows)
      this.anim[i] += dt
      const u = Math.min(1, this.anim[i] / ANIM_TIME)
      if (u >= 1) {
        this.state[i] = 2
        this.coin.setMatrixAt(i, this.hideMatrix)
        this.glow.setMatrixAt(i, this.hideMatrix)
        continue
      }
      const e = 1 - (1 - u) * (1 - u)
      d.position.set(
        this.fromX[i] + (carPos.x - this.fromX[i]) * e,
        this.fromY[i] + (carPos.y + 0.8 - this.fromY[i]) * e,
        this.fromZ[i] + (carPos.z - this.fromZ[i]) * e,
      )
      d.rotation.set(0, this.time * 2.4 + this.phase[i] + u * 12, 0)
      const sc = Math.max(0.001, 1 - u * u)
      d.scale.setScalar(sc)
      d.updateMatrix()
      this.coin.setMatrixAt(i, d.matrix)
      d.rotation.set(0, this.ph[i], 0)
      d.scale.setScalar(Math.max(0.001, (1 + u * 0.4) * (1 - u)))
      d.updateMatrix()
      this.glow.setMatrixAt(i, d.matrix)
    }
    this.coin.instanceMatrix.needsUpdate = true
    this.glow.instanceMatrix.needsUpdate = true
    return got
  }

  dispose() {
    this.parent.remove(this.coin, this.glow)
    this.coin.dispose()
    this.glow.dispose()
    this.disposables.forEach((x) => x.dispose())
  }
}
