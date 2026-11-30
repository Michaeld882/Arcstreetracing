import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TrackPath } from './track'
import { PATH_STEP } from './track'

export interface ProfilePoint {
  lat: number
  dy: number
  color?: [number, number, number]
  u?: number
}

function hash2(a: number, b: number) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/**
 * Sweep a cross-section profile along the path between two sample indices.
 * Triangles face upward when profile points go left to right.
 */
export function buildRibbon(
  path: TrackPath,
  i0: number,
  i1: number,
  profile: ProfilePoint[],
  opts: { vLength?: number; colorNoise?: number } = {},
): THREE.BufferGeometry {
  const rows = i1 - i0 + 1
  const cols = profile.length
  const pos = new Float32Array(rows * cols * 3)
  const uv = new Float32Array(rows * cols * 2)
  const hasColor = profile.some((p) => p.color)
  const col = hasColor ? new Float32Array(rows * cols * 3) : null
  const vLen = opts.vLength ?? 12
  const noise = opts.colorNoise ?? 0.06

  for (let r = 0; r < rows; r++) {
    const i = i0 + r
    const rx = path.rightX(i)
    const rz = path.rightZ(i)
    for (let c = 0; c < cols; c++) {
      const p = profile[c]
      const o = r * cols + c
      pos[o * 3] = path.x[i] + rx * p.lat
      pos[o * 3 + 1] = path.y[i] + p.dy
      pos[o * 3 + 2] = path.z[i] + rz * p.lat
      uv[o * 2] = p.u ?? c / (cols - 1)
      uv[o * 2 + 1] = (i * PATH_STEP) / vLen
      if (col && p.color) {
        const n = 1 + (hash2(i, c) - 0.5) * 2 * noise
        col[o * 3] = p.color[0] * n
        col[o * 3 + 1] = p.color[1] * n
        col[o * 3 + 2] = p.color[2] * n
      }
    }
  }
  const idx: number[] = []
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c
      const b = (r + 1) * cols + c
      const cc = a + 1
      const d = b + 1
      idx.push(a, cc, b, b, cc, d)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function rgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex)
  return [c.r, c.g, c.b]
}

/** Tint a geometry with a flat vertex colour and drop uv so parts can be merged. */
export function tinted(geo: THREE.BufferGeometry, hex: string, shade = 1): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo
  const c = new THREE.Color(hex).multiplyScalar(shade)
  const n = g.attributes.position.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r
    arr[i * 3 + 1] = c.g
    arr[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
  g.deleteAttribute('uv')
  return g
}

export function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))
  parts.forEach((p) => p.dispose())
  return merged
}

export interface BatchItem {
  matrix: THREE.Matrix4
  color: THREE.Color | null
}

/** Collects instances and emits one InstancedMesh per track section so frustum culling works. */
export class Batcher {
  private sections = new Map<number, BatchItem[]>()
  private dummy = new THREE.Object3D()
  count = 0

  constructor(
    private geo: THREE.BufferGeometry,
    private mat: THREE.Material,
    private sectionLength = 400,
  ) {}

  add(s: number, x: number, y: number, z: number, yaw: number, scale: number | THREE.Vector3, color?: THREE.Color) {
    const d = this.dummy
    d.position.set(x, y, z)
    d.rotation.set(0, yaw, 0)
    if (typeof scale === 'number') d.scale.setScalar(scale)
    else d.scale.copy(scale)
    d.updateMatrix()
    const key = Math.floor(s / this.sectionLength)
    const item: BatchItem = { matrix: d.matrix.clone(), color: color ?? null }
    const list = this.sections.get(key)
    if (list) list.push(item)
    else this.sections.set(key, [item])
    this.count++
  }

  build(parent: THREE.Object3D) {
    for (const items of this.sections.values()) {
      const mesh = new THREE.InstancedMesh(this.geo, this.mat, items.length)
      items.forEach((it, i) => {
        mesh.setMatrixAt(i, it.matrix)
        if (it.color) mesh.setColorAt(i, it.color)
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
      mesh.matrixAutoUpdate = false
      parent.add(mesh)
    }
  }
}
