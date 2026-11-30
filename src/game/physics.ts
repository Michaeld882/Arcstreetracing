import type { CarStats, TrackDef } from './data'
import type { TrackPath } from './track'
import { makePoint } from './track'

export const CAR_LEN = 4.4
export const CAR_WIDTH = 1.9

export interface PlayerState {
  s: number // distance along the road
  d: number // lateral offset from centre line (+ right)
  v: number // forward speed m/s
  vd: number // lateral speed
  steer: number // smoothed steering -1..1
  yaw: number // visual yaw relative to road
  nitro: number // current nitro units
  boosting: boolean
  drifting: boolean
  hitCooldown: number
  wheelSpin: number
  topSpeed: number
}

export interface Controls {
  steer: number
  brake: boolean
  nitro: boolean
  throttle: boolean
}

export interface StepEvents {
  wallImpact: number // lateral impact speed when hitting a wall (0 if none)
  boostStarted: boolean
}

export function createPlayer(nitroCap: number, startNitro = 0.35): PlayerState {
  return {
    s: 12,
    d: 0,
    v: 0,
    vd: 0,
    steer: 0,
    yaw: 0,
    nitro: nitroCap * startNitro,
    boosting: false,
    drifting: false,
    hitCooldown: 0,
    wheelSpin: 0,
    topSpeed: 0,
  }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const pt = makePoint()

export function roadHalfWidth(track: TrackDef) {
  return (track.lanes * track.laneWidth) / 2
}

export function laneCenter(track: TrackDef, lane: number) {
  return -roadHalfWidth(track) + track.laneWidth * (lane + 0.5)
}

export function stepPlayer(
  p: PlayerState,
  c: Controls,
  stats: CarStats,
  track: TrackDef,
  path: TrackPath,
  dt: number,
): StepEvents {
  const ev: StepEvents = { wallImpact: 0, boostStarted: false }
  const limit = roadHalfWidth(track) - 0.05

  p.steer += (c.steer - p.steer) * (1 - Math.exp(-9 * dt))
  p.hitCooldown = Math.max(0, p.hitCooldown - dt)

  // drifting: brake while steering at speed
  const wasDrifting = p.drifting
  p.drifting = c.brake && Math.abs(p.steer) > 0.25 && p.v > 24
  if (p.drifting && !wasDrifting) p.vd *= 1.15

  // nitro
  const wasBoosting = p.boosting
  p.boosting = c.nitro && p.nitro > 0 && !c.brake
  if (p.boosting) {
    p.nitro = Math.max(0, p.nitro - 25 * dt)
    if (!wasBoosting) ev.boostStarted = true
  }
  if (p.drifting) p.nitro = Math.min(stats.nitroCap, p.nitro + 15 * dt)

  // longitudinal
  const vmax = stats.topSpeed + (p.boosting ? 24 : 0)
  if (c.brake) {
    p.v -= (p.drifting ? 7 : 40) * dt
  } else if (c.throttle) {
    if (p.v < vmax) {
      const ratio = clamp(p.v / vmax, 0, 1)
      const a = stats.accel * 0.85 * (p.boosting ? 1.9 : 1) * Math.max(0.08, 1 - Math.pow(ratio, 2.2))
      p.v = Math.min(vmax, p.v + a * dt)
    } else {
      p.v += (vmax - p.v) * Math.min(1, 1.6 * dt)
    }
  } else {
    p.v -= 12 * dt
  }
  p.v = Math.max(0, p.v)
  p.topSpeed = Math.max(p.topSpeed, p.v)

  // lateral
  const speedFactor = clamp(p.v / 16, 0, 1)
  const highSpeed = 1 - 0.22 * clamp((p.v - 30) / 40, 0, 1)
  const target = p.steer * stats.handling * speedFactor * highSpeed * (p.drifting ? 1.45 : 1)
  const response = p.drifting ? 2.8 : 8 + stats.handling * 0.4
  p.vd += (target - p.vd) * (1 - Math.exp(-response * dt))

  // centrifugal drift on bends
  path.at(p.s, pt)
  const push = pt.k * p.v * p.v * track.centrifugal
  const pushV = clamp(push, -13, 13)

  p.s += p.v * dt
  p.d += (p.vd + pushV) * dt

  // walls
  if (p.d > limit || p.d < -limit) {
    const side = p.d > 0 ? 1 : -1
    p.d = side * limit
    const into = p.vd * side
    if (into > 0.5) {
      if (into > 3.5 && p.hitCooldown <= 0) {
        ev.wallImpact = into
        p.hitCooldown = 0.5
        p.v *= 0.9
      }
      p.vd = -p.vd * 0.25
    }
    p.v = Math.max(0, p.v - p.v * 0.55 * dt)
  }

  // visual yaw
  const yawTarget = clamp(-(p.vd / Math.max(p.v, 14)) * 1.1, -0.5, 0.5) - (p.drifting ? p.steer * 0.35 : 0)
  p.yaw += (yawTarget - p.yaw) * (1 - Math.exp(-8 * dt))
  p.wheelSpin += (p.v / 0.34) * dt
  return ev
}
