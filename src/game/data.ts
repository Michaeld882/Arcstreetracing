import type { CarId, TrackId, UpgradeKey, Upgrades } from './types'

export const MAX_UPGRADE = 5
export const UPGRADE_COSTS = [200, 400, 700, 1100, 1600]

export const UPGRADE_INFO: Record<UpgradeKey, { label: string; hint: string }> = {
  speed: { label: 'Speed', hint: 'Higher top speed' },
  handling: { label: 'Handling', hint: 'Sharper steering and drifts' },
  accel: { label: 'Acceleration', hint: 'Faster launch and recovery' },
  nitro: { label: 'Nitro', hint: 'Bigger nitro tank' },
}

export const UPGRADE_KEYS: UpgradeKey[] = ['speed', 'handling', 'accel', 'nitro']

export interface CarDef {
  id: CarId
  name: string
  tagline: string
  style: 'gt' | 'wedge' | 'hatch'
  base: { topSpeed: number; accel: number; handling: number; nitro: number }
}

export const CARS: CarDef[] = [
  {
    id: 'viper',
    name: 'Viper GT',
    tagline: 'Balanced grand tourer',
    style: 'gt',
    base: { topSpeed: 62, accel: 22, handling: 11, nitro: 100 },
  },
  {
    id: 'comet',
    name: 'Comet R',
    tagline: 'Top speed monster',
    style: 'wedge',
    base: { topSpeed: 68, accel: 19, handling: 9.5, nitro: 90 },
  },
  {
    id: 'nova',
    name: 'Nova S',
    tagline: 'Nimble and punchy',
    style: 'hatch',
    base: { topSpeed: 58, accel: 24, handling: 12.5, nitro: 110 },
  },
]

export const COLORS: { id: string; name: string; hex: string }[] = [
  { id: 'arc', name: 'Arc Blue', hex: '#2f6bff' },
  { id: 'crimson', name: 'Crimson', hex: '#e11d48' },
  { id: 'sunset', name: 'Sunset', hex: '#ff7a1a' },
  { id: 'lime', name: 'Volt', hex: '#7ddc1f' },
  { id: 'violet', name: 'Violet', hex: '#8b5cf6' },
  { id: 'gold', name: 'Gold', hex: '#f5b301' },
  { id: 'pearl', name: 'Pearl', hex: '#eef0f4' },
  { id: 'midnight', name: 'Midnight', hex: '#151a2b' },
]

export interface CurveDef {
  amp: number
  scale: number
  phase: number
}

export interface TrackDef {
  id: TrackId
  name: string
  blurb: string
  lanes: number
  laneWidth: number
  length: number
  checkpoints: number[]
  startTime: number
  bonusTime: number
  starTimes: [number, number] // time to finish for 3 stars, 2 stars
  trafficCount: number
  trafficSpeed: [number, number]
  seed: number
  centrifugal: number
  headings: CurveDef[]
  hills: CurveDef[]
  sky: { top: string; mid: string; horizon: string }
  fog: string
  fogNear: number
  fogFar: number
  sun: { color: string; intensity: number; dir: [number, number, number] }
  hemi: { sky: string; ground: string; intensity: number }
}

export const TRACKS: Record<TrackId, TrackDef> = {
  highway: {
    id: 'highway',
    name: 'Arc City Run',
    blurb: 'Neon-lit city boulevard between glowing towers, with heavy traffic and long sweeping bends.',
    lanes: 4,
    laneWidth: 3.7,
    length: 5000,
    checkpoints: [1250, 2500, 3750],
    startTime: 45,
    bonusTime: 18,
    starTimes: [84, 96],
    trafficCount: 13,
    trafficSpeed: [20, 36],
    seed: 7,
    centrifugal: 0.3,
    headings: [
      { amp: 0.35, scale: 700, phase: 1.0 },
      { amp: 0.14, scale: 260, phase: 0.3 },
      { amp: 0.05, scale: 110, phase: 2.0 },
    ],
    hills: [
      { amp: 7, scale: 520, phase: 0.5 },
      { amp: 3, scale: 190, phase: 1.0 },
    ],
    sky: { top: '#262f8f', mid: '#8a55d6', horizon: '#f6b9cf' },
    fog: '#eab6d2',
    fogNear: 90,
    fogFar: 720,
    sun: { color: '#ffc4a8', intensity: 2.3, dir: [-0.5, 0.35, -0.8] },
    hemi: { sky: '#a090ff', ground: '#5e4a72', intensity: 1.15 },
  },
  mountain: {
    id: 'mountain',
    name: 'Mountain Highway',
    blurb: 'Narrow mountain road above the clouds with tight hairpins. Brake and drift through the bends.',
    lanes: 3,
    laneWidth: 3.6,
    length: 4200,
    checkpoints: [1050, 2100, 3150],
    startTime: 45,
    bonusTime: 18,
    starTimes: [84, 98],
    trafficCount: 9,
    trafficSpeed: [18, 30],
    seed: 21,
    centrifugal: 0.55,
    headings: [
      { amp: 0.8, scale: 360, phase: 0.2 },
      { amp: 0.42, scale: 165, phase: 2.0 },
      { amp: 0.18, scale: 85, phase: 0.6 },
    ],
    hills: [
      { amp: 24, scale: 430, phase: 0.0 },
      { amp: 9, scale: 150, phase: 1.4 },
    ],
    sky: { top: '#1f7be6', mid: '#7fc2ff', horizon: '#d6efff' },
    fog: '#cfe8fb',
    fogNear: 70,
    fogFar: 640,
    sun: { color: '#fff4dd', intensity: 2.6, dir: [0.6, 0.9, -0.4] },
    hemi: { sky: '#a7d3ff', ground: '#5b6b4e', intensity: 1.25 },
  },
}

export const TRACK_LIST: TrackDef[] = [TRACKS.highway, TRACKS.mountain]

export interface CarStats {
  topSpeed: number
  accel: number
  handling: number
  nitroCap: number
}

export function computeStats(car: CarDef, up: Upgrades): CarStats {
  return {
    topSpeed: car.base.topSpeed + up.speed * 2.4,
    accel: car.base.accel + up.accel * 1.8,
    handling: car.base.handling + up.handling * 0.7,
    nitroCap: car.base.nitro + up.nitro * 12,
  }
}

const RANGES: Record<UpgradeKey, [number, number]> = {
  speed: [56, 82],
  accel: [17, 34],
  handling: [8.5, 16.5],
  nitro: [85, 175],
}

export function statValue(key: UpgradeKey, stats: CarStats): number {
  const raw =
    key === 'speed' ? stats.topSpeed : key === 'accel' ? stats.accel : key === 'handling' ? stats.handling : stats.nitroCap
  const [lo, hi] = RANGES[key]
  return Math.min(1, Math.max(0.04, (raw - lo) / (hi - lo)))
}

export function getCar(id: CarId): CarDef {
  return CARS.find((c) => c.id === id) ?? CARS[0]
}

export function starsFor(track: TrackDef, time: number): number {
  if (time <= track.starTimes[0]) return 3
  if (time <= track.starTimes[1]) return 2
  return 1
}

export function rewardFor(
  track: TrackDef,
  won: boolean,
  stars: number,
  progress: number,
  pickups: number,
  coins: number,
): number {
  const base = Math.round(progress * track.length * 0.04)
  const bonus = won ? 150 + stars * 100 : 0
  return base + bonus + pickups * 5 + coins * 5
}
