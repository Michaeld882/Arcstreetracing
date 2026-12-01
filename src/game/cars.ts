import * as THREE from 'three'
import type { CarDef } from './data'
import { makeBillboard as makeLogoTexture, makeSoftDot, makeStripes } from './textures'

let carEnv: THREE.Texture | null = null
export function setCarEnvironment(t: THREE.Texture) {
  carEnv = t
}

const STYLE = {
  gt: { len: 1, h: 1, cabinX: 0, cabinH: 1, wing: 1 },
  wedge: { len: 1.05, h: 0.9, cabinX: -0.12, cabinH: 0.88, wing: 1.5 },
  hatch: { len: 0.9, h: 1.08, cabinX: 0.12, cabinH: 1.14, wing: 0.55 },
} as const

export interface PlayerCar {
  group: THREE.Group
  body: THREE.Group
  bodyMat: THREE.MeshStandardMaterial
  tailMat: THREE.MeshBasicMaterial
  glow: THREE.Mesh
  spinners: THREE.Object3D[]
  steerers: THREE.Object3D[]
  exhaust: THREE.Vector3[]
  setColor: (hex: string) => void
  setBraking: (b: boolean) => void
  dispose: () => void
}

function shape(points: [number, number][], sx: number, sy: number) {
  const s = new THREE.Shape()
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x * sx, y * sy) : s.lineTo(x * sx, y * sy)))
  s.closePath()
  return s
}

function extrude(s: THREE.Shape, width: number, bevel: number) {
  const depth = Math.max(0.01, width - bevel * 2)
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 4,
  })
  g.translate(0, 0, -depth / 2)
  g.rotateY(Math.PI / 2) // shape x (forward) -> -z
  return g
}

export function buildPlayerCar(def: CarDef, color: string): PlayerCar {
  const st = STYLE[def.style]
  const geos: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []
  const track = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g)
    return g
  }
  const mat = <T extends THREE.Material>(m: T) => {
    mats.push(m)
    return m
  }

  const bodyMat = mat(
    new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.28, envMap: carEnv, envMapIntensity: 1.15 }),
  )
  const glassMat = mat(
    new THREE.MeshStandardMaterial({ color: '#0b121f', metalness: 0.9, roughness: 0.06, envMap: carEnv, envMapIntensity: 1.3 }),
  )
  const darkMat = mat(new THREE.MeshStandardMaterial({ color: '#12151c', metalness: 0.3, roughness: 0.6 }))
  const tireMat = mat(new THREE.MeshLambertMaterial({ color: '#15171c' }))
  const rimMat = mat(new THREE.MeshStandardMaterial({ color: '#d7dde8', metalness: 0.9, roughness: 0.25, envMap: carEnv }))
  const lightMat = mat(new THREE.MeshBasicMaterial({ color: '#fff4d2' }))
  const tailMat = mat(new THREE.MeshBasicMaterial({ color: '#b3101f' }))

  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const bodyPts: [number, number][] = [
    [-2.1, 0.3],
    [-2.18, 0.62],
    [-1.95, 0.86],
    [-1.2, 0.94],
    [0, 0.98],
    [1.0, 0.95],
    [1.85, 0.72],
    [2.12, 0.52],
    [2.12, 0.34],
    [1.85, 0.27],
  ]
  const bodyMesh = new THREE.Mesh(track(extrude(shape(bodyPts, st.len, st.h), 1.9, 0.13)), bodyMat)
  body.add(bodyMesh)

  const cabinPts: [number, number][] = [
    [-1.25 + st.cabinX, 0.9],
    [-0.72 + st.cabinX, 1.36],
    [0.38 + st.cabinX, 1.38],
    [0.98 + st.cabinX, 0.94],
  ]
  const cabin = new THREE.Mesh(track(extrude(shape(cabinPts, st.len, st.cabinH * st.h), 1.5, 0.1)), glassMat)
  cabin.position.y = (st.cabinH - 1) * -0.02
  body.add(cabin)
  const roof = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 0.05, 1.05 * st.len)), bodyMat)
  roof.position.set(0, 1.4 * st.cabinH * st.h + 0.01, (-0.17 - st.cabinX) * st.len + 0.0)
  roof.position.z = -(-0.17 + st.cabinX) * st.len
  body.add(roof)

  // front splitter, skirts, diffuser
  const splitter = new THREE.Mesh(track(new THREE.BoxGeometry(1.95, 0.06, 0.4)), darkMat)
  splitter.position.set(0, 0.2, -2.2 * st.len)
  body.add(splitter)
  for (const x of [-0.96, 0.96]) {
    const skirt = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.1, 2.2)), darkMat)
    skirt.position.set(x, 0.24, 0)
    body.add(skirt)
  }
  const diffuser = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.12, 0.3)), darkMat)
  diffuser.position.set(0, 0.26, 2.2 * st.len)
  body.add(diffuser)

  // lights
  for (const x of [-0.62, 0.62]) {
    const head = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.1, 0.12)), lightMat)
    head.position.set(x, 0.6 * st.h, -2.16 * st.len)
    head.rotation.x = 0.3
    body.add(head)
  }
  const tail = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.1, 0.1)), tailMat)
  tail.position.set(0, 0.72 * st.h, 2.18 * st.len)
  body.add(tail)

  // spoiler
  const wing = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.06, 0.42 * st.wing)), bodyMat)
  wing.position.set(0, 1.18 * st.h, 2.05 * st.len)
  body.add(wing)
  for (const x of [-0.5, 0.5]) {
    const sup = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.3 * st.h, 0.14)), darkMat)
    sup.position.set(x, 1.02 * st.h, 2.0 * st.len)
    body.add(sup)
  }
  for (const x of [-0.86, 0.86]) {
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.22, 0.46 * st.wing)), darkMat)
    plate.position.set(x, 1.2 * st.h, 2.05 * st.len)
    body.add(plate)
  }
  // mirrors
  for (const x of [-1.0, 1.0]) {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.12, 0.14)), bodyMat)
    m.position.set(x, 1.02 * st.h, (-0.62 + st.cabinX * -1) * st.len)
    body.add(m)
  }
  // exhaust tips
  const exhaust: THREE.Vector3[] = []
  for (const x of [-0.5, 0.5]) {
    const tip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8)), rimMat)
    tip.rotation.x = Math.PI / 2
    tip.position.set(x, 0.36, 2.28 * st.len)
    body.add(tip)
    exhaust.push(new THREE.Vector3(x, 0.36, 2.4 * st.len))
  }

  // wheels
  const spinners: THREE.Object3D[] = []
  const steerers: THREE.Object3D[] = []
  const tireGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 18))
  tireGeo.rotateZ(Math.PI / 2)
  const rimGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 12))
  rimGeo.rotateZ(Math.PI / 2)
  const spokeGeo = track(new THREE.BoxGeometry(0.33, 0.06, 0.44))
  for (const [x, z] of [
    [-0.92, -1.35],
    [0.92, -1.35],
    [-0.92, 1.35],
    [0.92, 1.35],
  ] as const) {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.36, z * st.len)
    const spin = new THREE.Group()
    spin.add(new THREE.Mesh(tireGeo, tireMat))
    spin.add(new THREE.Mesh(rimGeo, rimMat))
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(spokeGeo, darkMat)
      sp.rotation.x = (i * Math.PI) / 3
      spin.add(sp)
    }
    pivot.add(spin)
    body.add(pivot)
    spinners.push(spin)
    if (z < 0) steerers.push(pivot)
  }

  // blob shadow and underglow
  const shadowTex = makeSoftDot()
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.0, 5.8)),
    mat(new THREE.MeshBasicMaterial({ map: shadowTex, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false })),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.04
  group.add(shadow)
  const glow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.4, 4.6)),
    mat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        color: '#3d8bff',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  )
  glow.rotation.x = -Math.PI / 2
  glow.position.y = 0.07
  group.add(glow)

  return {
    group,
    body,
    bodyMat,
    tailMat,
    glow,
    spinners,
    steerers,
    exhaust,
    setColor: (hex: string) => bodyMat.color.set(hex),
    setBraking: (b: boolean) => tailMat.color.set(b ? '#ff3a4d' : '#b3101f'),
    dispose: () => {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      shadowTex.dispose()
    },
  }
}

// ---------------------------------------------------------------- traffic

export type TrafficKind = 'sedan' | 'van' | 'truck'

export interface TrafficMesh {
  group: THREE.Group
  len: number
  width: number
}

const trafficGeo = {
  sedanBody: new THREE.BoxGeometry(1.9, 0.75, 4.3),
  sedanCab: new THREE.BoxGeometry(1.6, 0.6, 2.2),
  vanBody: new THREE.BoxGeometry(2.0, 1.9, 5.0),
  truckCab: new THREE.BoxGeometry(2.4, 2.6, 2.2),
  truckTrailer: new THREE.BoxGeometry(2.5, 3.0, 6.6),
  wheel: new THREE.CylinderGeometry(0.42, 0.42, 0.32, 10).rotateZ(Math.PI / 2),
  tail: new THREE.BoxGeometry(1.4, 0.14, 0.08),
}
const trafficMat = {
  glass: new THREE.MeshLambertMaterial({ color: '#1a2233' }),
  tire: new THREE.MeshLambertMaterial({ color: '#16181d' }),
  tail: new THREE.MeshBasicMaterial({ color: '#ff2f40' }),
  trailer: null as THREE.MeshLambertMaterial | null,
}

function trailerMaterial() {
  if (!trafficMat.trailer) {
    const tex = makeLogoTexture('wide')
    trafficMat.trailer = new THREE.MeshLambertMaterial({ map: tex })
  }
  return trafficMat.trailer
}

export function buildTrafficCar(kind: TrafficKind, color: string): TrafficMesh {
  const g = new THREE.Group()
  const paint = new THREE.MeshLambertMaterial({ color })
  const addWheels = (len: number, width: number, zs: number[]) => {
    for (const z of zs) {
      for (const x of [-width / 2, width / 2]) {
        const w = new THREE.Mesh(trafficGeo.wheel, trafficMat.tire)
        w.position.set(x, 0.42, z * len)
        g.add(w)
      }
    }
  }
  if (kind === 'sedan') {
    const b = new THREE.Mesh(trafficGeo.sedanBody, paint)
    b.position.y = 0.75
    g.add(b)
    const c = new THREE.Mesh(trafficGeo.sedanCab, trafficMat.glass)
    c.position.set(0, 1.4, 0.2)
    g.add(c)
    addWheels(4.3, 1.9, [-0.3, 0.3])
    const t = new THREE.Mesh(trafficGeo.tail, trafficMat.tail)
    t.position.set(0, 0.95, 2.17)
    g.add(t)
    return { group: g, len: 4.3, width: 1.9 }
  }
  if (kind === 'van') {
    const b = new THREE.Mesh(trafficGeo.vanBody, paint)
    b.position.y = 1.35
    g.add(b)
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 0.1), trafficMat.glass)
    c.position.set(0, 1.9, -2.5)
    g.add(c)
    addWheels(5, 2.0, [-0.28, 0.3])
    const t = new THREE.Mesh(trafficGeo.tail, trafficMat.tail)
    t.position.set(0, 0.7, 2.52)
    g.add(t)
    return { group: g, len: 5, width: 2.0 }
  }
  const cab = new THREE.Mesh(trafficGeo.truckCab, paint)
  cab.position.set(0, 1.7, -3.9)
  g.add(cab)
  const wind = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 0.1), trafficMat.glass)
  wind.position.set(0, 2.4, -5.02)
  g.add(wind)
  const trailer = new THREE.Mesh(trafficGeo.truckTrailer, [
    trailerMaterial(),
    trailerMaterial(),
    new THREE.MeshLambertMaterial({ color: '#e8ecf3' }),
    new THREE.MeshLambertMaterial({ color: '#e8ecf3' }),
    new THREE.MeshLambertMaterial({ color: '#e8ecf3' }),
    new THREE.MeshLambertMaterial({ color: '#e8ecf3' }),
  ])
  trailer.position.set(0, 2.0, 0.9)
  g.add(trailer)
  for (const z of [-3.9, 0.2, 1.7]) {
    for (const x of [-1.2, 1.2]) {
      const w = new THREE.Mesh(trafficGeo.wheel, trafficMat.tire)
      w.position.set(x, 0.42, z)
      g.add(w)
    }
  }
  const t = new THREE.Mesh(trafficGeo.tail, trafficMat.tail)
  t.position.set(0, 0.9, 4.22)
  g.add(t)
  g.position.z = 0
  const wrapper = new THREE.Group()
  g.position.z = 0.4
  wrapper.add(g)
  return { group: wrapper, len: 9.2, width: 2.5 }
}

// ---------------------------------------------------------------- road obstacles

export type ObstacleKind = 'cones' | 'barrier' | 'broken'

export interface ObstacleMesh {
  group: THREE.Group
  len: number
  width: number
  hard: boolean
}

const obstacleGeo = {
  cone: new THREE.ConeGeometry(0.3, 0.78, 8).translate(0, 0.39, 0),
  coneBase: new THREE.BoxGeometry(0.7, 0.06, 0.7).translate(0, 0.03, 0),
  barrier: new THREE.BoxGeometry(2.7, 0.8, 0.3).translate(0, 0.85, 0),
  leg: new THREE.BoxGeometry(0.12, 0.9, 0.7).translate(0, 0.45, 0),
  lamp: new THREE.BoxGeometry(0.3, 0.2, 0.3).translate(0, 1.4, 0),
  hazard: new THREE.BoxGeometry(0.28, 0.16, 0.1),
}
let stripeMat: THREE.MeshLambertMaterial | null = null
const obstacleMat = {
  cone: new THREE.MeshLambertMaterial({ color: '#ff6a1a' }),
  base: new THREE.MeshLambertMaterial({ color: '#2a2d36' }),
  amber: new THREE.MeshBasicMaterial({ color: '#ffb02e' }),
}

export function buildObstacle(kind: ObstacleKind): ObstacleMesh {
  const g = new THREE.Group()
  if (kind === 'cones') {
    for (const z of [-1.8, 0, 1.8]) {
      const c = new THREE.Mesh(obstacleGeo.cone, obstacleMat.cone)
      c.position.set(0, 0, z)
      const b = new THREE.Mesh(obstacleGeo.coneBase, obstacleMat.base)
      b.position.set(0, 0, z)
      g.add(c, b)
    }
    return { group: g, len: 4.4, width: 1.5, hard: false }
  }
  if (kind === 'barrier') {
    if (!stripeMat) {
      stripeMat = new THREE.MeshLambertMaterial({ map: makeStripes() })
    }
    const bar = new THREE.Mesh(obstacleGeo.barrier, stripeMat)
    g.add(bar)
    for (const x of [-1.1, 1.1]) {
      const leg = new THREE.Mesh(obstacleGeo.leg, obstacleMat.base)
      leg.position.x = x
      g.add(leg)
    }
    const lamp = new THREE.Mesh(obstacleGeo.lamp, obstacleMat.amber)
    lamp.position.x = -1
    g.add(lamp)
    return { group: g, len: 1.6, width: 2.9, hard: true }
  }
  const car = buildTrafficCar('sedan', '#7b828f')
  g.add(car.group)
  for (const [x, z] of [
    [-0.85, -2.15],
    [0.85, -2.15],
    [-0.85, 2.2],
    [0.85, 2.2],
  ] as const) {
    const h = new THREE.Mesh(obstacleGeo.hazard, obstacleMat.amber)
    h.position.set(x, 0.85, z)
    g.add(h)
  }
  return { group: g, len: car.len, width: car.width, hard: true }
}
