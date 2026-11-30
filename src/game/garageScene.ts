import * as THREE from 'three'
import { buildPlayerCar, type PlayerCar } from './cars'
import type { CarDef } from './data'
import { canvasTexture } from './textures'

/** Turntable showroom used by the Garage screen. */
export class GarageScene {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
  private car: PlayerCar | null = null
  private turntable = new THREE.Group()
  private angle = 0.7
  private disposables: { dispose: () => void }[] = []

  constructor() {
    const bg = canvasTexture(8, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#0a1330')
      g.addColorStop(0.6, '#16306b')
      g.addColorStop(1, '#2a5bd6')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    })
    this.scene.background = bg
    this.disposables.push(bg)

    this.scene.add(new THREE.HemisphereLight('#9ec5ff', '#1a2140', 1.2))
    const key = new THREE.DirectionalLight('#ffffff', 2.4)
    key.position.set(4, 6, 5)
    this.scene.add(key)
    const rim = new THREE.PointLight('#4da3ff', 60, 20, 1.5)
    rim.position.set(-5, 2, -4)
    this.scene.add(rim)
    const warm = new THREE.PointLight('#ffb27a', 30, 18, 1.5)
    warm.position.set(5, 1.5, -3)
    this.scene.add(warm)

    const baseGeo = new THREE.CylinderGeometry(3.6, 3.8, 0.3, 48)
    const baseMat = new THREE.MeshStandardMaterial({ color: '#0f1628', metalness: 0.6, roughness: 0.35 })
    const base = new THREE.Mesh(baseGeo, baseMat)
    base.position.y = -0.15
    this.scene.add(base)
    const ringGeo = new THREE.TorusGeometry(3.5, 0.05, 8, 64)
    const ringMat = new THREE.MeshBasicMaterial({ color: '#59b0ff' })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.02
    this.scene.add(ring)
    const floorGeo = new THREE.CircleGeometry(40, 32)
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0a1022', metalness: 0.3, roughness: 0.8 })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.31
    this.scene.add(floor)
    this.disposables.push(baseGeo, baseMat, ringGeo, ringMat, floorGeo, floorMat)

    this.scene.add(this.turntable)
  }

  setCar(def: CarDef, color: string) {
    if (this.car) {
      this.turntable.remove(this.car.group)
      this.car.dispose()
    }
    this.car = buildPlayerCar(def, color)
    this.car.glow.visible = false
    this.turntable.add(this.car.group)
  }

  setColor(color: string) {
    this.car?.setColor(color)
  }

  update(dt: number, width: number, height: number) {
    const aspect = width / height
    this.angle += dt * 0.55
    this.turntable.rotation.y = this.angle
    const dist = aspect < 1 ? 15 / Math.max(0.55, aspect) : 11.5
    this.camera.aspect = aspect
    this.camera.position.set(dist * 0.62, 2.4 + dist * 0.07, dist * 0.78)
    this.camera.lookAt(0, 0.75, 0)
    // keep the car clear of the side panel (landscape) or bottom sheet (portrait)
    if (aspect >= 1) this.camera.setViewOffset(width, height, Math.min(190, width * 0.2), 0, width, height)
    else this.camera.setViewOffset(width, height, 0, height * 0.16, width, height)
    this.camera.updateProjectionMatrix()
    if (this.car) {
      this.car.spinners.forEach((w) => (w.rotation.x -= dt * 2))
    }
  }

  dispose() {
    this.car?.dispose()
    this.disposables.forEach((d) => d.dispose())
  }
}
