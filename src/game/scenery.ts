import * as THREE from 'three'
import { Batcher } from './geometry'
import {
  bigMountainGeometry,
  buildingGeometry,
  hillGeometry,
  lampGeometry,
  lampHeadGeometry,
  makeBillboard,
  makeGantry,
  makeGate,
  makeSignPost,
  pineGeometry,
  postGeometry,
  rockGeometry,
  roundTreeGeometry,
  tallPoleGeometry,
} from './props'
import {
  makeBanner,
  makeBillboard as billboardTexture,
  makeChecker,
  makeChevron,
  makeGantrySign,
  makeSpeedSign,
  makeHangingBanner,
  makeWindowsPair,
} from './textures'
import { makePoint } from './track'
import type { WorldCtx } from './world'
import { yieldFrame } from './world'

type Keep = <T extends { dispose: () => void }>(d: T) => T

export async function populateScenery(ctx: WorldCtx, keep: Keep, progress: (p: number) => void) {
  const { track, path, index, half, rng, root, quality } = ctx
  const dens = quality === 'low' ? 0.55 : 1
  const total = track.length + 450
  const env = track.env
  const hw = env !== 'mountain'
  const city = env === 'city'
  const tmp = makePoint()
  const loc = (s: number, lat: number) => {
    path.at(s, tmp)
    return { x: tmp.x + tmp.rx * lat, z: tmp.z + tmp.rz * lat, y: tmp.y, h: tmp.h, k: tmp.k }
  }

  const flatMat = keep(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  const pine = new Batcher(keep(pineGeometry()), flatMat)
  const round = new Batcher(keep(roundTreeGeometry()), flatMat)
  const rocks = new Batcher(keep(rockGeometry()), flatMat)
  const posts = new Batcher(keep(postGeometry()), flatMat)
  const lamps = new Batcher(keep(lampGeometry()), flatMat)
  const lampHeads = new Batcher(keep(lampHeadGeometry()), keep(new THREE.MeshBasicMaterial({ color: '#ffe9a8' })))
  const peaks = new Batcher(keep(bigMountainGeometry()), flatMat, 600)
  const hills = new Batcher(keep(hillGeometry()), flatMat, 600)

  // ---- trees
  const step = (city ? 16 : env === 'highway' ? 7 : 6) / dens
  for (let s = 24; s < total; s += step + rng() * 7) {
    for (const side of [-1, 1]) {
      const off = city ? 6 + rng() * 22 : env === 'highway' ? 8 + rng() * 55 : side < 0 ? 5 + rng() * 90 : 5 + rng() * 65
      const lat = side * (half + off)
      const p = loc(s, lat)
      if (!index.isClear(p.x, p.z, half + 5)) continue
      const dy = ctx.groundDyAt(side, lat)
      const sc = 0.8 + rng() * 0.8
      const t = 0.8 + rng() * 0.4
      const col = new THREE.Color(t * (0.9 + rng() * 0.2), t, t * (0.85 + rng() * 0.2))
      const useRound = hw ? rng() < 0.55 : rng() < 0.08
      ;(useRound ? round : pine).add(s, p.x, p.y + dy - 0.1, p.z, rng() * 6.28, sc, col)
    }
  }
  progress(0.25)
  await yieldFrame()

  // ---- rocks on the mountain pass
  if (!hw) {
    for (let s = 20; s < total; s += 12 / dens + rng() * 8) {
      for (const side of [-1, 1]) {
        const lat = side * (half + 3.6 + rng() * 14)
        const p = loc(s, lat)
        if (!index.isClear(p.x, p.z, half + 3)) continue
        const t = 0.75 + rng() * 0.4
        rocks.add(s, p.x, p.y + ctx.groundDyAt(side, lat) - 0.2, p.z, rng() * 6.28, 0.6 + rng() * 1.8, new THREE.Color(t, t, t))
      }
    }
  }

  // ---- guard-rail posts and lamps
  for (let s = 0; s < total; s += 6) {
    for (const side of [-1, 1]) {
      const p = loc(s, side * (half + 0.9))
      posts.add(s, p.x, p.y, p.z, p.h, 1)
    }
  }
  if (hw) {
    for (let s = 40; s < total; s += city ? 60 : 90) {
      for (const side of [-1, 1]) {
        const p = loc(s, side * (half + 1.6))
        const yaw = p.h + (side < 0 ? Math.PI / 2 : -Math.PI / 2)
        lamps.add(s, p.x, p.y, p.z, yaw, 1)
        lampHeads.add(s, p.x, p.y, p.z, yaw, 1)
      }
    }
  }
  progress(0.45)
  await yieldFrame()

  // ---- city blocks along the boulevard (a few distant towers on highways)
  if (hw) {
    const win = makeWindowsPair()
    keep(win.map)
    keep(win.emissive)
    const bMat = keep(
      new THREE.MeshLambertMaterial({
        map: win.map,
        emissive: '#ffffff',
        emissiveMap: win.emissive,
        emissiveIntensity: track.night ? 1.1 : city ? 0.5 : 0.3,
      }),
    )
    const dims: [number, number, number][] = [
      [16, 34, 16],
      [20, 62, 18],
      [14, 22, 24],
      [24, 96, 20],
      [18, 48, 30],
    ]
    const batchers = dims.map(([w, h, d]) => new Batcher(keep(buildingGeometry(w, h, d)), bMat, 500))
    for (let s = 30; s < total; s += (city ? 20 + rng() * 16 : 110 + rng() * 90) / dens) {
      for (const side of [-1, 1]) {
        const lat = side * (half + (city ? 16 + rng() * 60 : 70 + rng() * 130))
        const p = loc(s, lat)
        if (!index.isClear(p.x, p.z, half + (city ? 17 : 60))) continue
        const col = new THREE.Color().setHSL(0.62 + rng() * 0.16, 0.3, 0.62 + rng() * 0.3)
        batchers[Math.floor(rng() * batchers.length)].add(s, p.x, p.y - 2.5, p.z, p.h, 0.85 + rng() * 0.3, col)
      }
    }
    batchers.forEach((b) => b.build(root))

    // hanging Arc banners on slim poles
    const bannerTex = keep(makeHangingBanner())
    const bannerGeo = keep(new THREE.PlaneGeometry(1.5, 3.4))
    bannerGeo.translate(0.8, 4.4, 0)
    const bannerMat = keep(new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }))
    const banners = new Batcher(bannerGeo, bannerMat, 400)
    const poles = new Batcher(keep(tallPoleGeometry()), flatMat, 400)
    for (let s = 70; s < track.length + 200; s += (city ? 120 : 280) / dens) {
      for (const side of [-1, 1]) {
        const p = loc(s, side * (half + 2.3))
        poles.add(s, p.x, p.y, p.z, p.h, 1)
        banners.add(s, p.x, p.y, p.z, p.h, new THREE.Vector3(side > 0 ? -1 : 1, 1, 1))
      }
    }
    banners.build(root)
    poles.build(root)
  }

  // ---- far mountains and hills
  for (let s = -150; s < total + 150; s += 150 / Math.min(1, dens + 0.2)) {
    for (const side of [-1, 1]) {
      const lat = side * (half + (hw ? 330 : 270) + rng() * 330)
      const p = loc(Math.max(0, s), lat)
      if (!index.isClear(p.x, p.z, 150)) continue
      const w = (hw ? 230 : 200) + rng() * (hw ? 200 : 300)
      const h = (hw ? 130 : 260) + rng() * (hw ? 140 : 260)
      const t = 0.85 + rng() * 0.25
      peaks.add(s, p.x, p.y - (hw ? 4 : 110), p.z, rng() * 6, new THREE.Vector3(w / 2, h / 1.65, w / 2), new THREE.Color(t, t, t * 1.05))
    }
  }
  if (hw) {
    for (let s = 0; s < total; s += 90) {
      for (const side of [-1, 1]) {
        const lat = side * (half + 130 + rng() * 170)
        const p = loc(s, lat)
        if (!index.isClear(p.x, p.z, 110)) continue
        const t = 0.8 + rng() * 0.3
        const w = 120 + rng() * 140
        hills.add(s, p.x, p.y - 4, p.z, rng() * 6, new THREE.Vector3(w / 2, 30 + rng() * 40, w / 2), new THREE.Color(t, t, t))
      }
    }
  }
  for (const b of [pine, round, rocks, posts, lamps, lampHeads, peaks, hills]) b.build(root)
  progress(0.7)
  await yieldFrame()

  // ---- branded billboards, gantries, signs
  const logo = keep(billboardTexture('logo'))
  const wide = keep(billboardTexture('wide'))
  const tag = keep(billboardTexture('tag'))
  const kinds: [THREE.Texture, number, number][] = [
    [logo, 12, 6],
    [wide, 18, 4.5],
    [tag, 12, 6],
  ]
  const bbS: number[] = []
  for (let s = 420; s < track.length - 150; s += (hw ? 560 : 780) + rng() * 120) bbS.push(s)
  bbS.forEach((s, i) => {
    const side = i % 2 === 0 ? 1 : -1
    const [tex, w, h] = kinds[i % kinds.length]
    const lat = side * (half + 13 + rng() * 5)
    const p = loc(s, lat)
    if (!index.isClear(p.x, p.z, half + 8)) return
    const g = makeBillboard(tex, w, h)
    g.position.set(p.x, p.y + ctx.groundDyAt(side, lat), p.z)
    g.rotation.y = p.h - side * 0.3
    root.add(g)
  })

  const gantryTex = keep(makeGantrySign())
  const gantryS: number[] = []
  for (let s = 800; s < track.length - 200; s += hw ? 1100 : 1700) gantryS.push(s)
  for (const s of gantryS) {
    const p = loc(s, 0)
    const g = makeGantry(gantryTex, half * 2)
    g.position.set(p.x, p.y, p.z)
    g.rotation.y = p.h
    root.add(g)
  }

  const limitSet = env === 'highway' ? ['120', '100'] : env === 'city' ? ['60', '50'] : ['50', '40', '30']
  const limits: string[] = []
  for (let s = 300; s < track.length; s += 800) limits.push(limitSet[limits.length % limitSet.length])
  limits.forEach((txt, i) => {
    const s = 300 + i * 800
    const p = loc(s, half + 2.4)
    const g = makeSignPost(keep(makeSpeedSign(txt)), 1.8)
    g.position.set(p.x, p.y, p.z)
    g.rotation.y = p.h
    root.add(g)
  })

  if (!hw) {
    const chev = keep(makeChevron())
    for (let s = 100; s < track.length; s += 18) {
      const p = loc(s, 0)
      if (Math.abs(p.k) < 0.0035) continue
      const side = p.k > 0 ? 1 : -1
      const q = loc(s, side * (half + 2.2))
      const g = makeSignPost(chev, 1.5)
      g.scale.x = p.k > 0 ? -1 : 1
      g.position.set(q.x, q.y, q.z)
      g.rotation.y = q.h
      root.add(g)
    }
  }
  progress(0.85)
  await yieldFrame()

  // ---- start, checkpoint and finish gates
  const roadW = half * 2
  const checker = keep(makeChecker())
  checker.repeat.set(track.lanes * 2, 1)
  const stripe = (s: number, mat: THREE.Material, len = 3) => {
    const p = loc(s, 0)
    const grp = new THREE.Group()
    grp.position.set(p.x, p.y + 0.03, p.z)
    grp.rotation.order = 'YXZ'
    grp.rotation.y = p.h
    grp.rotation.x = Math.atan(tmp.slope)
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(roadW, len)), mat)
    m.rotation.x = -Math.PI / 2
    grp.add(m)
    root.add(grp)
  }
  const polyOff = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }
  const checkerMat = keep(new THREE.MeshBasicMaterial({ map: checker, ...polyOff }))
  const startMat = keep(new THREE.MeshBasicMaterial({ color: '#ffffff', ...polyOff }))
  const cpMat = keep(new THREE.MeshBasicMaterial({ color: '#38e8a8', transparent: true, opacity: 0.85, ...polyOff }))

  const addGate = (s: number, tex: THREE.Texture, color: string) => {
    const p = loc(s, 0)
    const g = makeGate(tex, roadW, color)
    g.position.set(p.x, p.y, p.z)
    g.rotation.y = p.h
    root.add(g)
  }
  addGate(40, keep(makeBanner('START', 'ARC STREET RACING', '#1b3d9a', '#2f6bff')), '#2b3a66')
  stripe(40, startMat, 0.8)
  const cpTex = keep(makeBanner('CHECKPOINT', 'TIME EXTENDED', '#0a8f6a', '#2fd18a'))
  for (const s of track.checkpoints) {
    addGate(s, cpTex, '#0d5c47')
    stripe(s, cpMat, 1.2)
  }
  addGate(track.length, keep(makeBanner('FINISH', 'BUILT ON ARC', '#0c0f1a', '#3b4a6b')), '#1a2030')
  stripe(track.length, checkerMat, 4)
}
