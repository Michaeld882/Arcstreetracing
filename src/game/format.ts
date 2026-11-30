import type { SpeedUnit } from './types'

export function formatTime(t: number): string {
  const v = Math.max(0, t)
  const m = Math.floor(v / 60)
  const s = Math.floor(v % 60)
  const cs = Math.floor((v * 100) % 100)
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

export function formatClock(t: number): string {
  const v = Math.max(0, Math.ceil(t))
  const m = Math.floor(v / 60)
  const s = v % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function toDisplaySpeed(ms: number, unit: SpeedUnit): number {
  return Math.round(ms * (unit === 'kmh' ? 3.6 : 2.23694))
}

export function unitLabel(unit: SpeedUnit): string {
  return unit === 'kmh' ? 'km/h' : 'mph'
}
