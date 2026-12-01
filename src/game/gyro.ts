import type { GyroStatus } from './types'

const D2R = Math.PI / 180

interface PermissionCtor {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

/**
 * Tilt steering. Reads device orientation, works out how far the phone is rotated
 * like a steering wheel (relative to the screen, so it works in landscape and portrait)
 * and turns that into a steering value from -1 (left) to 1 (right).
 */
export class Gyro {
  status: GyroStatus = 'idle'
  sensitivity = 0.8
  deadzone = 3.5
  neutral = 0
  invert = false
  onStatus: ((s: GyroStatus) => void) | null = null

  private roll = 0
  private lastT = 0
  private hasSample = false
  private listening = false

  private setStatus(s: GyroStatus) {
    if (this.status === s) return
    this.status = s
    this.onStatus?.(s)
  }

  private handle = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return
    const b = e.beta * D2R
    const g = e.gamma * D2R
    // "up" direction expressed in the device frame
    const ux = -Math.cos(b) * Math.sin(g)
    const uy = Math.sin(b)
    // rotate into screen coordinates so landscape and portrait both work
    const angle = (window.screen.orientation?.angle ?? 0) * D2R
    const sx = ux * Math.cos(angle) - uy * Math.sin(angle)
    const sy = ux * Math.sin(angle) + uy * Math.cos(angle)
    if (Math.hypot(sx, sy) < 0.3) return // phone lying flat: roll is meaningless
    const roll = Math.atan2(-sx, sy) / D2R
    // time-based low-pass filter so smoothing does not depend on the sensor rate
    const now = e.timeStamp || performance.now()
    const dtMs = Math.min(50, Math.max(4, now - this.lastT))
    this.lastT = now
    if (!this.hasSample) {
      this.roll = roll
      this.hasSample = true
    } else {
      let d = roll - this.roll
      if (d > 180) d -= 360
      if (d < -180) d += 360
      this.roll += d * (1 - Math.exp(-dtMs / 70))
    }
    if (this.status !== 'active') this.setStatus('active')
  }

  private start() {
    if (this.listening) return
    window.addEventListener('deviceorientation', this.handle)
    this.listening = true
  }

  /** Call from a tap: iOS only shows its permission prompt in response to a user gesture. */
  async enable(): Promise<GyroStatus> {
    if (this.status === 'active') return this.status
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      this.setStatus('unavailable')
      return this.status
    }
    const ctor = window.DeviceOrientationEvent as unknown as PermissionCtor
    if (typeof ctor.requestPermission === 'function') {
      try {
        const res = await ctor.requestPermission()
        if (res !== 'granted') {
          this.setStatus('denied')
          return this.status
        }
      } catch {
        this.setStatus('denied')
        return this.status
      }
    }
    this.start()
    this.setStatus('waiting')
    await new Promise((r) => setTimeout(r, 1200))
    if (this.status === 'waiting') this.setStatus('unavailable')
    return this.status
  }

  disable() {
    if (this.listening) window.removeEventListener('deviceorientation', this.handle)
    this.listening = false
    this.hasSample = false
    this.status = 'idle'
  }

  /** Current tilt in degrees relative to the neutral position (+ is right). */
  get angle(): number {
    if (this.status !== 'active') return 0
    let d = this.roll - this.neutral
    if (d > 180) d -= 360
    if (d < -180) d += 360
    return this.invert ? -d : d
  }

  /**
   * Steering from -1 to 1. A dead zone around neutral ignores small movements and the response
   * starts at zero beyond it, so there is no jump. Full lock needs about 40 degrees at sensitivity 1.
   */
  get steer(): number {
    const a = Math.max(-90, Math.min(90, this.angle))
    const dead = Math.max(0.5, this.deadzone)
    const full = 40 / Math.min(1.5, Math.max(0.5, this.sensitivity))
    const mag = Math.max(0, Math.abs(a) - dead)
    const x = Math.min(1, mag / Math.max(5, full - dead))
    return Math.sign(a) * Math.pow(x, 1.35)
  }

  /** Store the current phone position as neutral. Returns the stored angle or null without a sensor. */
  calibrate(): number | null {
    if (this.status !== 'active' || !this.hasSample) return null
    this.neutral = this.roll
    return this.neutral
  }
}
