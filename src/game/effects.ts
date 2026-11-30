import * as THREE from 'three'

const VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uScale;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(1.0, aSize * uScale / max(0.1, -mv.z));
    vAlpha = aAlpha;
    vColor = aColor;
  }
`
const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 t = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(vColor, t.a * vAlpha);
    #include <colorspace_fragment>
  }
`

/** Fixed-capacity GPU point particles (smoke, sparks, flames). */
export class Particles {
  readonly points: THREE.Points
  private material: THREE.ShaderMaterial
  private n: number
  private pos: Float32Array
  private vel: Float32Array
  private life: Float32Array
  private maxLife: Float32Array
  private size0: Float32Array
  private size1: Float32Array
  private alpha0: Float32Array
  private sizeAttr: Float32Array
  private alphaAttr: Float32Array
  private colorAttr: Float32Array
  private geo: THREE.BufferGeometry
  private cursor = 0
  private drag: number
  private gravity: number

  constructor(capacity: number, tex: THREE.Texture, additive: boolean, drag = 1.5, gravity = 0) {
    this.n = capacity
    this.drag = drag
    this.gravity = gravity
    this.pos = new Float32Array(capacity * 3)
    this.vel = new Float32Array(capacity * 3)
    this.life = new Float32Array(capacity)
    this.maxLife = new Float32Array(capacity).fill(1)
    this.size0 = new Float32Array(capacity)
    this.size1 = new Float32Array(capacity)
    this.alpha0 = new Float32Array(capacity)
    this.sizeAttr = new Float32Array(capacity)
    this.alphaAttr = new Float32Array(capacity)
    this.colorAttr = new Float32Array(capacity * 3)
    this.life.fill(0)
    this.pos.fill(0)
    this.geo = new THREE.BufferGeometry()
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizeAttr, 1))
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphaAttr, 1))
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.colorAttr, 3))
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uMap: { value: tex }, uScale: { value: 600 } },
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    this.points = new THREE.Points(this.geo, this.material)
    this.points.frustumCulled = false
  }

  setScale(s: number) {
    this.material.uniforms.uScale.value = s
  }

  emit(
    p: THREE.Vector3,
    v: THREE.Vector3,
    life: number,
    size0: number,
    size1: number,
    color: THREE.Color,
    alpha = 1,
  ) {
    const i = this.cursor
    this.cursor = (this.cursor + 1) % this.n
    this.pos[i * 3] = p.x
    this.pos[i * 3 + 1] = p.y
    this.pos[i * 3 + 2] = p.z
    this.vel[i * 3] = v.x
    this.vel[i * 3 + 1] = v.y
    this.vel[i * 3 + 2] = v.z
    this.life[i] = life
    this.maxLife[i] = life
    this.size0[i] = size0
    this.size1[i] = size1
    this.alpha0[i] = alpha
    this.colorAttr[i * 3] = color.r
    this.colorAttr[i * 3 + 1] = color.g
    this.colorAttr[i * 3 + 2] = color.b
  }

  update(dt: number) {
    const damp = Math.exp(-this.drag * dt)
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) {
        this.alphaAttr[i] = 0
        continue
      }
      this.life[i] -= dt
      const t = 1 - Math.max(0, this.life[i]) / this.maxLife[i]
      this.vel[i * 3] *= damp
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * damp - this.gravity * dt
      this.vel[i * 3 + 2] *= damp
      this.pos[i * 3] += this.vel[i * 3] * dt
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt
      this.sizeAttr[i] = this.size0[i] + (this.size1[i] - this.size0[i]) * t
      this.alphaAttr[i] = this.alpha0[i] * (1 - t) * (1 - t)
    }
    this.geo.attributes.position.needsUpdate = true
    this.geo.attributes.aSize.needsUpdate = true
    this.geo.attributes.aAlpha.needsUpdate = true
    this.geo.attributes.aColor.needsUpdate = true
  }

  clear() {
    this.life.fill(0)
    this.alphaAttr.fill(0)
    this.geo.attributes.aAlpha.needsUpdate = true
  }

  dispose() {
    this.geo.dispose()
    this.material.dispose()
  }
}

/** Wind streaks flying past the camera. Visible at high speed and during nitro. */
export class SpeedStreaks {
  readonly lines: THREE.LineSegments
  private n: number
  private off: Float32Array
  private geo: THREE.BufferGeometry
  private mat: THREE.LineBasicMaterial
  private pos: Float32Array

  constructor(count = 40) {
    this.n = count
    this.off = new Float32Array(count * 3)
    this.pos = new Float32Array(count * 6)
    this.geo = new THREE.BufferGeometry()
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3))
    this.mat = new THREE.LineBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
    this.lines = new THREE.LineSegments(this.geo, this.mat)
    this.lines.frustumCulled = false
    for (let i = 0; i < count; i++) this.respawn(i, true)
  }

  private respawn(i: number, initial: boolean) {
    const a = Math.random() * Math.PI * 2
    const r = 2.2 + Math.random() * 7
    this.off[i * 3] = Math.cos(a) * r
    this.off[i * 3 + 1] = Math.sin(a) * r * 0.6
    this.off[i * 3 + 2] = initial ? 6 + Math.random() * 70 : 60 + Math.random() * 30
  }

  update(dt: number, cam: THREE.Camera, speed: number, strength: number) {
    this.mat.opacity = strength * 0.55
    this.lines.visible = strength > 0.02
    if (!this.lines.visible) return
    const fwd = new THREE.Vector3()
    cam.getWorldDirection(fwd)
    const right = new THREE.Vector3().crossVectors(fwd, cam.up).normalize()
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize()
    const len = Math.min(14, speed * 0.16)
    for (let i = 0; i < this.n; i++) {
      this.off[i * 3 + 2] -= speed * dt * 1.0
      if (this.off[i * 3 + 2] < 2) this.respawn(i, false)
      const ox = this.off[i * 3]
      const oy = this.off[i * 3 + 1]
      const oz = this.off[i * 3 + 2]
      const bx = cam.position.x + right.x * ox + up.x * oy + fwd.x * oz
      const by = cam.position.y + right.y * ox + up.y * oy + fwd.y * oz
      const bz = cam.position.z + right.z * ox + up.z * oy + fwd.z * oz
      this.pos[i * 6] = bx
      this.pos[i * 6 + 1] = by
      this.pos[i * 6 + 2] = bz
      this.pos[i * 6 + 3] = bx + fwd.x * len
      this.pos[i * 6 + 4] = by + fwd.y * len
      this.pos[i * 6 + 5] = bz + fwd.z * len
    }
    this.geo.attributes.position.needsUpdate = true
  }

  dispose() {
    this.geo.dispose()
    this.mat.dispose()
  }
}
