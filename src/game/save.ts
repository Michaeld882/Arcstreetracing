import { CARS, COLORS } from './data'
import type { CarId, SaveData, Settings, Upgrades } from './types'

const KEY = 'arc-street-racing:v1'

const zeroUpgrades = (): Upgrades => ({ speed: 0, handling: 0, accel: 0, nitro: 0 })

export const DEFAULT_SETTINGS: Settings = {
  steering: 'tilt',
  tiltSensitivity: 1,
  tiltNeutral: 0,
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
    selectedTrack: 'highway',
    colors,
    upgrades,
    bestTimes: {},
    settings: { ...DEFAULT_SETTINGS },
  }
}

export function loadSave(): SaveData {
  const base = defaultSave()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return base
    const data = JSON.parse(raw) as Partial<SaveData>
    const merged: SaveData = {
      ...base,
      ...data,
      colors: { ...base.colors, ...(data.colors ?? {}) },
      upgrades: { ...base.upgrades },
      bestTimes: { ...(data.bestTimes ?? {}) },
      settings: { ...base.settings, ...(data.settings ?? {}) },
    }
    for (const c of CARS) {
      merged.upgrades[c.id] = { ...zeroUpgrades(), ...(data.upgrades?.[c.id] ?? {}) }
    }
    if (!CARS.some((c) => c.id === merged.selectedCar)) merged.selectedCar = 'viper'
    if (merged.selectedTrack !== 'highway' && merged.selectedTrack !== 'mountain') merged.selectedTrack = 'highway'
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
