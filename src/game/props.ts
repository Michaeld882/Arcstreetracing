import * as THREE from 'three'
import { mergeParts, tinted } from './geometry'

/** Low-poly geometry factories for scenery. Everything is flat shaded with vertex colours. */

export function pineGeometry(): THREE.BufferGeometry {
  const trunk = new THREE.CylinderGeometry(0.22, 0.3, 1.6, 5)
  trunk.translate(0, 0.8, 0)
  const c1 = new THREE.ConeGeometry(2.3, 3.8, 7)
  c1.translate(0, 3, 0)
  const c2 = new THREE.ConeGeometry(1.8, 3.4, 7)
  c2.translate(0, 5, 0)
  const c3 = new THREE.ConeGeometry(1.2, 3, 7)
  c3.translate(0, 6.9, 0)
  return mergeParts([tinted(trunk, '#5a3b22'), tinted(c1, '#2e7d3a'), tinted(c2, '#389448', 1.05), tinted(c3, '#43a955', 1.1)])
}

export function roundTreeGeometry(): THREE.BufferGeometry {
  const trunk = new THREE.CylinderGeometry(0.25, 0.35, 2.6, 5)
  trunk.translate(0, 1.3, 0)
  const crown = new THREE.IcosahedronGeometry(2.4, 0)
  crown.scale(1, 0.9, 1)
  crown.translate(0, 4.2, 0)
  const crown2 = new THREE.IcosahedronGeometry(1.5, 0)
  crown2.translate(1.1, 5.2, 0.4)
  return mergeParts([tinted(trunk, '#6b4a2f'), tinted(crown, '#5cae3a'), tinted(crown2, '#74c54a')])
}

export function rockGeometry(): THREE.BufferGeometry {
  const g = new THREE.DodecahedronGeometry(1.6, 0)
  g.scale(1.3, 0.8, 1)
  g.translate(0, 0.5, 0)
  return mergeParts([tinted(g, '#8d939c')])
}

export function bigMountainGeometry(): THREE.BufferGeometry {
  const base = new THREE.ConeGeometry(1, 1.6, 7)
  base.translate(0, 0.8, 0)
  const cap = new THREE.ConeGeometry(0.34, 0.5, 7)
  cap.translate(0, 1.4, 0)
  return mergeParts([tinted(base, '#6b7a99'), tinted(cap, '#f2f6ff', 1)])
}

export function hillGeometry(): THREE.BufferGeometry {
  const base = new THREE.ConeGeometry(1, 0.9, 8)
  base.translate(0, 0.45, 0)
  return mergeParts([tinted(base, '#6a9a58')])
}

export function lampGeometry(): THREE.BufferGeometry {
  const pole = new THREE.BoxGeometry(0.16, 8, 0.16)
  pole.translate(0, 4, 0)
  const arm = new THREE.BoxGeometry(0.12, 0.12, 2.6)
  arm.translate(0, 8, 1.3)
  return mergeParts([tinted(pole, '#7d8593'), tinted(arm, '#7d8593')])
}

export function lampHeadGeometry(): THREE.BufferGeometry {
  const head = new THREE.BoxGeometry(0.5, 0.18, 0.9)
  head.translate(0, 7.92, 2.5)
  return mergeParts([tinted(head, '#ffffff')])
}

export function postGeometry(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.14, 0.95, 0.14)
  g.translate(0, 0.475, 0)
  return mergeParts([tinted(g, '#4b525e')])
}

export function tallPoleGeometry(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.14, 6.6, 0.14)
  g.translate(0, 3.3, 0)
  return mergeParts([tinted(g, '#7d8593')])
}

export function buildingGeometry(w: number, h: number, d: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(0, h / 2, 0)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (Math.max(w, d) / 5), uv.getY(i) * (h / 5))
  }
  return g
}

function panel(tex: THREE.Texture, w: number, h: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false }),
  )
  return m
}

const steel = new THREE.MeshLambertMaterial({ color: '#8a93a3' })
const dark = new THREE.MeshLambertMaterial({ color: '#2b303b' })

/** Roadside billboard with two posts. Faces +z in local space (towards a driver heading -z). */
export function makeBillboard(tex: THREE.Texture, w = 14, h = 7): THREE.Group {
  const g = new THREE.Group()
  const postH = 6
  for (const x of [-w * 0.3, w * 0.3]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, postH, 0.4), steel)
    p.position.set(x, postH / 2, 0)
    g.add(p)
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, h + 0.6, 0.35), dark)
  frame.position.set(0, postH + h / 2 - 0.5, -0.05)
  g.add(frame)
  const face = panel(tex, w, h)
  face.position.set(0, postH + h / 2 - 0.5, 0.15)
  g.add(face)
  return g
}

export function makeGantry(tex: THREE.Texture, roadWidth: number): THREE.Group {
  const g = new THREE.Group()
  const half = roadWidth / 2 + 1.6
  for (const x of [-half, half]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.4, 0.6), steel)
    p.position.set(x, 4.2, 0)
    g.add(p)
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 1, 0.7, 0.7), steel)
  beam.position.set(0, 8.2, 0)
  g.add(beam)
  const w = Math.min(roadWidth * 0.8, 12)
  const face = panel(tex, w, w / 4)
  face.position.set(0, 6.6, 0.45)
  g.add(face)
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, w / 4 + 0.3, 0.3), dark)
  back.position.set(0, 6.6, 0.2)
  g.add(back)
  return g
}

export function makeSignPost(tex: THREE.Texture, size = 1.9): THREE.Group {
  const g = new THREE.Group()
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3, 0.12), steel)
  pole.position.y = 1.5
  g.add(pole)
  const face = panel(tex, size, size)
  face.position.set(0, 3.2, 0.1)
  g.add(face)
  return g
}

/** Checkpoint / start / finish arch spanning the road. Faces +z in local space. */
export function makeGate(tex: THREE.Texture, roadWidth: number, color: string): THREE.Group {
  const g = new THREE.Group()
  const half = roadWidth / 2 + 1.2
  const mat = new THREE.MeshLambertMaterial({ color })
  for (const x of [-half, half]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8, 0.9), mat)
    p.position.set(x, 4, 0)
    g.add(p)
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.9, 1.1, 1), mat)
  beam.position.set(0, 8, 0)
  g.add(beam)
  const w = half * 2 - 0.4
  const face = panel(tex, w, w / 4)
  face.position.set(0, 6.6, 0.1)
  g.add(face)
  return g
}

export function makePickup(): THREE.Group {
  const g = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 1.1, 10),
    new THREE.MeshBasicMaterial({ color: '#46c8ff' }),
  )
  core.rotation.z = Math.PI / 2
  g.add(core)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.18, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
  cap.rotation.z = Math.PI / 2
  cap.position.x = 0.6
  const cap2 = cap.clone()
  cap2.position.x = -0.6
  g.add(cap, cap2)
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.07, 6, 20),
    new THREE.MeshBasicMaterial({ color: '#7fe0ff', transparent: true, opacity: 0.8 }),
  )
  g.add(halo)
  const halo2 = halo.clone()
  halo2.rotation.y = Math.PI / 2
  g.add(halo2)
  return g
}
