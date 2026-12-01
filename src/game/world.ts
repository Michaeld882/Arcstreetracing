import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TrackDef } from './data'
import { buildRibbon, type ProfilePoint } from './geometry'
import { populateScenery } from './scenery'
import { groundDy, terrainProfile, type Off } from './terrain'
import { makeAsphalt, makeSkyTexture, makeSunGlow } from './textures'
import { mulberry32, PathIndex, TrackPath } from './track'
import type { Quality } from './types'

export interface World {
  track: TrackDef
  path: TrackPath
  scene: THREE.Scene
  boostLight: THREE.PointLight
  /** Keep sky, sun glow and the distant floor locked to the camera. */
  followCamera: (cam: THREE.Camera, pathY: number) => void
  dispose: () => void
}

export interface WorldCtx {
  track: TrackDef
  path: TrackPath
  index: PathIndex
  half: number
  rng: () => number
  quality: Quality
  root: THREE.Group
  left: Off[]
  right: Off[]
  groundDyAt: (side: number, lat: number) => number
}

export const yieldFrame = () => new Promise<void>((r) => setTimeout(r, 0))

const CHUNK = 100

export async function createWorld(
  track: TrackDef,
  quality: Quality,
  onProgress: (p: number) => void = () => {},
): Promise<World> {
  const scene = new THREE.Scene()
  const root = new THREE.Group()
  scene.add(root)
  const disposables: { dispose: () => void }[] = []
  const keep = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d)
    return d
  }

  const fogColor = new THREE.Color(track.fog)
  scene.fog = new THREE.Fog(fogColor, track.fogNear, track.fogFar)

  // sky
  const skyTex = keep(makeSkyTexture(track.sky.top, track.sky.mid, track.sky.horizon, track.night))
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(1000, 16, 12)),
    keep(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })),
  )
  sky.renderOrder = -3
  sky.frustumCulled = false
  scene.add(sky)

  const sunDir = new THREE.Vector3(...track.sun.dir).normalize()
  const glowTex = keep(makeSunGlow(
        track.night
          ? 'rgba(170,190,255,0.85)'
          : track.env === 'city'
            ? 'rgba(255,170,200,0.9)'
            : track.env === 'highway'
              ? 'rgba(255,200,130,0.9)'
              : 'rgba(255,245,215,0.8)',
      ))
  const sunGlow = new THREE.Sprite(
    keep(
      new THREE.SpriteMaterial({
        map: glowTex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        transparent: true,
        opacity: track.env === 'mountain' ? 0.7 : 1,
      }),
    ),
  )
  sunGlow.scale.setScalar(track.night ? 240 : track.env === 'mountain' ? 300 : 520)
  sunGlow.renderOrder = -2
  scene.add(sunGlow)

  // lights
  const hemi = new THREE.HemisphereLight(track.hemi.sky, track.hemi.ground, track.hemi.intensity)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(track.sun.color, track.sun.intensity)
  sun.position.copy(sunDir).multiplyScalar(100)
  scene.add(sun)
  const boostLight = new THREE.PointLight('#5fb8ff', 0, 28, 1.6)
  scene.add(boostLight)

  // distant floor
  const floor = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(4000, 4000)),
    keep(new THREE.MeshLambertMaterial({ color: track.env === 'city' ? '#3c3a56' : track.env === 'highway' ? (track.night ? '#1f3326' : '#4b8837') : '#2d5a49' })),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  onProgress(0.1)
  await yieldFrame()

  const path = new TrackPath(track)
  const index = new PathIndex(path)
  const half = (track.lanes * track.laneWidth) / 2
  const prof = terrainProfile(track)
  const rng = mulberry32(track.seed)

  // road surface, ground, guard rails
  const asphalt = keep(makeAsphalt(track.lanes, track.env === 'mountain' ? '#ffd23a' : '#f2f4f8'))
  asphalt.repeat.set(1, 1)
  const roadMat = keep(new THREE.MeshLambertMaterial({ map: asphalt }))
  const groundMat = keep(new THREE.MeshLambertMaterial({ vertexColors: true }))
  const railMat = keep(new THREE.MeshLambertMaterial({ color: '#c9ced8', side: THREE.DoubleSide }))

  const leftProfile: ProfilePoint[] = [...prof.left]
    .reverse()
    .map((p) => ({ lat: -(half + p.off), dy: p.dy, color: p.color }))
  const rightProfile: ProfilePoint[] = prof.right.map((p) => ({ lat: half + p.off, dy: p.dy, color: p.color }))
  const roadProfile: ProfilePoint[] = [
    { lat: -half, dy: 0, u: 0 },
    { lat: half, dy: 0, u: 1 },
  ]
  const railOff = 0.9
  const railL: ProfilePoint[] = [
    { lat: -(half + railOff), dy: 0.28 },
    { lat: -(half + railOff), dy: 0.92 },
  ]
  const railR: ProfilePoint[] = [
    { lat: half + railOff, dy: 0.28 },
    { lat: half + railOff, dy: 0.92 },
  ]

  const chunks = Math.ceil((path.count - 1) / CHUNK)
  for (let c = 0; c < chunks; c++) {
    const i0 = c * CHUNK
    const i1 = Math.min(path.count - 1, i0 + CHUNK)
    const road = new THREE.Mesh(buildRibbon(path, i0, i1, roadProfile, { vLength: 12 }), roadMat)
    const gl = buildRibbon(path, i0, i1, leftProfile)
    const gr = buildRibbon(path, i0, i1, rightProfile)
    const ground = new THREE.Mesh(mergeGeometries([gl, gr]), groundMat)
    gl.dispose()
    gr.dispose()
    const rl = buildRibbon(path, i0, i1, railL)
    const rr = buildRibbon(path, i0, i1, railR)
    const rails = new THREE.Mesh(mergeGeometries([rl, rr]), railMat)
    rl.dispose()
    rr.dispose()
    for (const m of [road, ground, rails]) {
      keep(m.geometry)
      root.add(m)
    }
    if (c % 4 === 3) {
      onProgress(0.1 + (0.45 * (c + 1)) / chunks)
      await yieldFrame()
    }
  }

  const ctx: WorldCtx = {
    track,
    path,
    index,
    half,
    rng,
    quality,
    root,
    left: prof.left,
    right: prof.right,
    groundDyAt: (side, lat) => groundDy(side < 0 ? prof.left : prof.right, Math.abs(lat) - half),
  }
  await populateScenery(ctx, keep, (p) => onProgress(0.55 + p * 0.45))
  onProgress(1)

  const tmp = new THREE.Vector3()
  const followCamera = (cam: THREE.Camera, pathY: number) => {
    sky.position.copy(cam.position)
    tmp.copy(sunDir).multiplyScalar(900).add(cam.position)
    sunGlow.position.copy(tmp)
    floor.position.set(cam.position.x, pathY + (track.env === 'mountain' ? -120 : -2.8), cam.position.z)
  }

  return {
    track,
    path,
    scene,
    boostLight,
    followCamera,
    dispose: () => {
      scene.traverse((o) => {
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose()
      })
      disposables.forEach((d) => d.dispose())
    },
  }
}

