export type TrackId = 'level1' | 'level2' | 'level3' | 'level4' | 'level5' | 'level6' | 'level7' | 'level8'
export type CarId = 'viper' | 'comet' | 'nova'
export type UpgradeKey = 'speed' | 'handling' | 'accel' | 'nitro'
export type Upgrades = Record<UpgradeKey, number>
export type Quality = 'low' | 'high'
export type SpeedUnit = 'kmh' | 'mph'

export type GyroStatus = 'idle' | 'waiting' | 'active' | 'denied' | 'unavailable'
export type SteeringMode = 'tilt' | 'buttons'

export interface Settings {
  steering: SteeringMode
  tiltSensitivity: number // 0.5 .. 2
  tiltNeutral: number // degrees, calibrated neutral roll
  tiltDeadzone: number // degrees around neutral that do nothing
  tiltInvert: boolean
  sound: boolean
  quality: Quality
  units: SpeedUnit
  vibration: boolean
}

export interface LevelRecord {
  time: number
  score: number
  stars: number
  coins: number
}

export interface SaveData {
  coins: number
  selectedCar: CarId
  selectedTrack: TrackId
  colors: Record<CarId, string>
  upgrades: Record<CarId, Upgrades>
  levels: Partial<Record<TrackId, LevelRecord>>
  settings: Settings
}

export type RacePhase = 'idle' | 'countdown' | 'racing' | 'paused' | 'finished'

export interface Toast {
  id: number
  text: string
  tone: 'good' | 'info' | 'warn'
}

export interface HudState {
  phase: RacePhase
  speed: number // m/s
  topSpeed: number // m/s, current cap (without nitro)
  timeLeft: number
  elapsed: number
  progress: number // 0..1
  distance: number // metres driven
  totalDistance: number
  checkpoints: number[] // progress fractions 0..1
  checkpointsPassed: number
  nitro: number // 0..1
  boosting: boolean
  drifting: boolean
  countdown: number // 3,2,1,0 (GO) or -1
  toast: Toast | null
  lowTime: boolean
  coins: number
  coinsTotal: number
  coinGain: number // coins picked up by the latest pickup
  steer: number // -1..1 current steering
  level: number
}

export interface RaceResult {
  won: boolean
  track: TrackId
  time: number
  progress: number
  distance: number
  stars: number
  coins: number
  isBest: boolean
  bestTime: number | null
  topSpeed: number
  pickups: number
  nearMisses: number
  usdcCoins: number
  usdcTotal: number
  level: number
  score: number
}

export interface EngineEvents {
  onHud: (hud: HudState) => void
  onResult: (result: RaceResult) => void
  onGyro: (status: GyroStatus) => void
}
