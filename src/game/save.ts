import { CARS, COLORS } from './data'
import type { CarId, SaveData, Settings, TrackId, Upgrades } from './types'

const KEY = 'arc-street-racing:v2'
const OLD_KEY = 'arc-street-racing:v1'

const zeroUpgrades = (): Upgrades => ({ speed: 0, handling: 0, accel: 0, nitro: 0 })

export const DEFAULT_SETTINGS: Settings = {
  steering: 'tilt',
  tiltSensitivity: 0.8,
  tiltNeutral: 0,
  tiltDeadzone: 3.5,
  tiltInvert: false,
  sound: true,
  quality: 'high',
  units: 'kmh',
  vibration: true,
}

export function defaultSave(): SaveData {
  const colors = {} as Record<CarId, string>
  const upgrades = {} as Record<CarId, Upgrades>
  CARS.forEach((c, i) => {
    colors[c.id] = COLORS[i % COLORS.length].hex
    upgrades[c.id] = zeroUpgrades()
  })
  return {
    coins: 600,
    selectedCar: 'viper',
    selectedTrack: 'level1',
    colors,
    upgrades,
    levels: {},
    settings: { ...DEFAULT_SETTINGS },
  }
}

export function loadSave(): SaveData {
  const base = defaultSave()
  try {
    const current = localStorage.getItem(KEY)
    const raw = current ?? localStorage.getItem(OLD_KEY)
    if (!raw) return base
    const data = JSON.parse(raw) as Partial<SaveData>
    const merged: SaveData = {
      ...base,
      ...data,
      colors: { ...base.colors, ...(data.colors ?? {}) },
      upgrades: { ...base.upgrades },
      levels: { ...(data.levels ?? {}) },
      settings: { ...base.settings, ...(data.settings ?? {}) },
    }
    for (const c of CARS) {
      merged.upgrades[c.id] = { ...zeroUpgrades(), ...(data.upgrades?.[c.id] ?? {}) }
    }
    if (!CARS.some((c) => c.id === merged.selectedCar)) merged.selectedCar = 'viper'
    if (!/^level[1-8]$/.test(merged.selectedTrack)) merged.selectedTrack = 'level1'
    if (!current) merged.settings.tiltSensitivity = 0.8 // older, more sensitive steering curve: start from the new default
    const sens = merged.settings.tiltSensitivity
    merged.settings.tiltSensitivity = Math.min(1.5, Math.max(0.5, Number.isFinite(sens) ? sens : 0.8))
    const dz = merged.settings.tiltDeadzone
    merged.settings.tiltDeadzone = Math.min(8, Math.max(1, Number.isFinite(dz) ? dz : 3.5))
    if (typeof merged.coins !== 'number' || Number.isNaN(merged.coins)) merged.coins = base.coins
    return merged
  } catch {
    return base
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // storage unavailable (private mode); progress simply won't persist
  }
}

export function bestTimesOf(levels: SaveData['levels']): Partial<Record<TrackId, number>> {
  const out: Partial<Record<TrackId, number>> = {}
  for (const [id, rec] of Object.entries(levels) as [TrackId, NonNullable<SaveData['levels'][TrackId]>][]) {
    out[id] = rec.time
  }
  return out
}
