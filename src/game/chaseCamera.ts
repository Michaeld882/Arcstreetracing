import * as THREE from 'three'

const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/** Third-person chase camera with heading lag, speed-driven FOV and shake. */
export class ChaseCamera {
  private heading = 0
  private dist = 7.4
  private height = 2.9
  private look = new THREE.Vector3()
  private fov = 60
  shake = 0
  private ready = false
  private t = 0

  snap() {
    this.ready = false
  }

  update(
    dt: number,
    cam: THREE.PerspectiveCamera,
    anchor: THREE.Vector3,
    lookAt: THREE.Vector3,
    heading: number,
    speed01: number,
    boosting: boolean,
    aspect: number,
  ) {
    this.t += dt
    if (!this.ready) {
      this.heading = heading
      this.look.copy(lookAt)
      this.ready = true
    }
    this.heading += wrap(heading - this.heading) * (1 - Math.exp(-5 * dt))
    const k = 1 - Math.exp(-4 * dt)
    this.dist += ((boosting ? 8.8 : 7.3 + speed01 * 0.5) - this.dist) * k
    this.height += ((boosting ? 2.6 : 2.9) - this.height) * k
    this.look.lerp(lookAt, 1 - Math.exp(-12 * dt))

    const fx = -Math.sin(this.heading)
    const fz = -Math.cos(this.heading)
    cam.position.set(anchor.x - fx * this.dist, anchor.y + this.height, anchor.z - fz * this.dist)

    this.shake = Math.max(0, this.shake - dt * 2.4)
    const amp = this.shake * 0.35 + (boosting ? 0.035 : 0) + speed01 * 0.008
    if (amp > 0.001) {
      cam.position.x += Math.sin(this.t * 71) * amp
      cam.position.y += Math.cos(this.t * 59) * amp
      cam.position.z += Math.sin(this.t * 83) * amp * 0.5
    }
    cam.lookAt(this.look)

    // keep the road wide enough in portrait by raising vertical FOV
    const base = 58 + speed01 * 8 + (boosting ? 10 : 0)
    const target = aspect < 1 ? Math.min(100, base * (1 + (1 - aspect) * 0.9)) : base
    this.fov += (target - this.fov) * (1 - Math.exp(-5 * dt))
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov
      cam.updateProjectionMatrix()
    }
  }

  get currentFov() {
    return this.fov
  }
}
