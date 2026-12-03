import type { CarStats, TrackDef } from './data'
import type { TrackPath } from './track'
import { makePoint } from './track'

export const CAR_LEN = 4.4
export const CAR_WIDTH = 1.9

export interface PlayerState {
  s: number // distance along the road
  d: number // lateral offset from centre line (+ right)
  v: number // forward speed m/s
  vd: number // lateral speed from steering
  kick: number // lateral speed from collisions, decays quickly
  steer: number // smoothed steering -1..1
  steerVel: number
  yaw: number // visual yaw relative to road
  nitro: number // current nitro units
  boosting: boolean
  boostAmt: number // eased 0..1
  brakeAmt: number // eased 0..1
  drifting: boolean // brake + steer at speed: charges nitro
  sliding: boolean // hard steering at high speed: visual slide only
  driftAmt: number // eased 0..1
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
    kick: 0,
    steer: 0,
    steerVel: 0,
    yaw: 0,
    nitro: nitroCap * startNitro,
    boosting: false,
    boostAmt: 0,
    brakeAmt: 0,
    drifting: false,
    sliding: false,
    driftAmt: 0,
    hitCooldown: 0,
    wheelSpin: 0,
    topSpeed: 0,
  }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
const pt = makePoint()

export function roadHalfWidth(track: TrackDef) {
  return (track.lanes * track.laneWidth) / 2
}

export function laneCenter(track: TrackDef, lane: number) {
  return -roadHalfWidth(track) + track.laneWidth * (lane + 0.5)
}

/** Distance from the wall where the car starts to be guided back onto the road. */
const EDGE_ZONE = 1.6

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

  // --- steering servo: a damped spring with a rate limit, so direction changes ramp instead of snapping
  const target = clamp(c.steer, -1, 1)
  p.steerVel += ((target - p.steer) * 70 - p.steerVel * 15) * dt
  p.steerVel = clamp(p.steerVel, -5.5, 5.5)
  p.steer = clamp(p.steer + p.steerVel * dt, -1, 1)
  p.hitCooldown = Math.max(0, p.hitCooldown - dt)

  // --- drift states
  const wasDrifting = p.drifting
  p.drifting = c.brake && Math.abs(p.steer) > 0.25 && p.v > 24
  p.sliding = !p.drifting && Math.abs(p.steer) > 0.7 && p.v > 42
  const driftGoal = p.drifting ? 1 : p.sliding ? 0.4 : 0
  p.driftAmt += (driftGoal - p.driftAmt) * ease(5, dt)
  if (p.drifting && !wasDrifting) p.vd *= 1.05

  // --- nitro
  const wasBoosting = p.boosting
  p.boosting = c.nitro && p.nitro > 0 && !c.brake
  if (p.boosting) {
    p.nitro = Math.max(0, p.nitro - 25 * dt)
    if (!wasBoosting) ev.boostStarted = true
  }
  if (p.drifting) p.nitro = Math.min(stats.nitroCap, p.nitro + 15 * dt)
  p.boostAmt += ((p.boosting ? 1 : 0) - p.boostAmt) * ease(6, dt)
  p.brakeAmt += ((c.brake ? 1 : 0) - p.brakeAmt) * ease(12, dt)

  // --- longitudinal: everything eases in and out
  const vmax = stats.topSpeed + 24 * p.boostAmt
  if (p.brakeAmt > 0.02) {
    p.v -= (p.drifting ? 8 : 38) * p.brakeAmt * dt
  }
  if (c.throttle && p.brakeAmt < 0.6) {
    const grip = 1 - p.brakeAmt
    if (p.v < vmax) {
      const ratio = clamp(p.v / vmax, 0, 1)
      const a = stats.accel * 0.85 * (1 + 0.9 * p.boostAmt) * Math.max(0.08, 1 - Math.pow(ratio, 2.2))
      p.v = Math.min(vmax, p.v + a * grip * dt)
    } else {
      p.v += (vmax - p.v) * ease(1.6, dt)
    }
  } else if (!c.throttle) {
    p.v -= 12 * dt
  }
  p.v = Math.max(0, p.v)
  p.topSpeed = Math.max(p.topSpeed, p.v)

  // --- lateral: target speed from steering, limited by a lateral acceleration
  const speedFactor = clamp(p.v / 14, 0, 1)
  const highSpeed = 1 - 0.38 * clamp((p.v - 30) / 45, 0, 1)
  const wanted = p.steer * stats.handling * 0.9 * speedFactor * highSpeed * (1 + 0.4 * p.driftAmt)
  const resp = (9 + stats.handling * 0.3) * (1 - p.driftAmt) + 3.2 * p.driftAmt
  const maxAcc = (26 + stats.handling * 1.2) * (1 - 0.35 * p.driftAmt)
  const dv = clamp((wanted - p.vd) * ease(resp, dt), -maxAcc * dt, maxAcc * dt)
  p.vd += dv
  const vdLimit = stats.handling * 1.6 + 3
  p.vd = clamp(p.vd, -vdLimit, vdLimit)

  // bends push the car outward
  path.at(p.s, pt)
  let pushV = clamp(pt.k * p.v * p.v * track.centrifugal, -13, 13)

  // gentle guidance away from the barrier so the car is never pinned against it
  const side = p.d >= 0 ? 1 : -1
  const pen = clamp((Math.abs(p.d) - (limit - EDGE_ZONE)) / EDGE_ZONE, 0, 1)
  if (pen > 0 && pushV * side > 0) pushV *= 1 - pen // bend stops pushing you into the wall
  const guide = -side * (3.6 * pen + 2.2 * pen * pen)

  p.kick *= Math.exp(-5 * dt)
  p.s += p.v * dt
  p.d += (p.vd + pushV + guide + p.kick) * dt

  // --- barriers: soft contact, small speed loss, pushed back inward
  if (Math.abs(p.d) > limit) {
    const wallSide = p.d > 0 ? 1 : -1
    p.d = wallSide * limit
    const into = (p.vd + p.kick) * wallSide
    if (into > 3.5 && p.hitCooldown <= 0) {
      ev.wallImpact = into
      p.hitCooldown = 0.45
      p.v *= 0.93
      p.kick = -wallSide * Math.min(4.5, 1.5 + into * 0.25)
    } else if (into > 0.5) {
      p.kick = Math.min(p.kick * wallSide, 0) * wallSide
    }
    if (p.vd * wallSide > 0) p.vd = 0
    p.v = Math.max(0, p.v - p.v * 0.12 * dt) // light scrape only
  }

  // --- visual yaw follows the lateral motion and drift
  const slip = (p.vd + p.kick * 0.6) / Math.max(p.v, 14)
  const yawTarget = clamp(-slip * 0.95, -0.35, 0.35) - p.steer * 0.38 * p.driftAmt
  p.yaw += (yawTarget - p.yaw) * ease(7, dt)
  p.yaw = clamp(p.yaw, -0.55, 0.55)
  p.wheelSpin += (p.v / 0.34) * dt
  return ev
}
