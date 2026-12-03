import { CARS, COLORS } from './data'
import type { CarId, SaveData, Settings, TrackId, Upgrades } from './types'

const KEY = 'arc-street-racing:v2'
const OLD_KEY = 'arc-street-racing:v1'

const zeroUpgrades = (): Upgrades => ({ speed: 0, handling: 0, accel: 0, nitro: 0 })

export const DEFAULT_SETTINGS: Settings = {
  steerSensitivity: 1,
  sound: true,
  quality: 'high',
  units: 'kmh',
  vibration: true,
}

/** Keep only the settings this version knows about (older saves had tilt options). */
function pickSettings(s: Partial<Settings>): Partial<Settings> {
  const out: Partial<Settings> = {}
  if (typeof s.sound === 'boolean') out.sound = s.sound
  if (s.quality === 'low' || s.quality === 'high') out.quality = s.quality
  if (s.units === 'kmh' || s.units === 'mph') out.units = s.units
  if (typeof s.vibration === 'boolean') out.vibration = s.vibration
  if (typeof s.steerSensitivity === 'number') out.steerSensitivity = s.steerSensitivity
  return out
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
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY)
    if (!raw) return base
    const data = JSON.parse(raw) as Partial<SaveData>
    const merged: SaveData = {
      ...base,
      ...data,
      colors: { ...base.colors, ...(data.colors ?? {}) },
      upgrades: { ...base.upgrades },
      levels: { ...(data.levels ?? {}) },
      settings: {
        ...base.settings,
        ...pickSettings((data.settings ?? {})),
      },
    }
    for (const c of CARS) {
      merged.upgrades[c.id] = { ...zeroUpgrades(), ...(data.upgrades?.[c.id] ?? {}) }
    }
    if (!CARS.some((c) => c.id === merged.selectedCar)) merged.selectedCar = 'viper'
    if (!/^level[1-8]$/.test(merged.selectedTrack)) merged.selectedTrack = 'level1'
    const sens = merged.settings.steerSensitivity
    merged.settings.steerSensitivity = Math.min(1.4, Math.max(0.6, Number.isFinite(sens) ? sens : 1))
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
