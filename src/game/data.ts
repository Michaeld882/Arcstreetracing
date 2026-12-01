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

export type EnvKind = 'highway' | 'city' | 'mountain'

interface Theme {
  sky: { top: string; mid: string; horizon: string }
  fog: string
  fogNear: number
  fogFar: number
  sun: { color: string; intensity: number; dir: [number, number, number] }
  hemi: { sky: string; ground: string; intensity: number }
  night?: boolean
}

const THEMES = {
  sunset: {
    sky: { top: '#3566d6', mid: '#ff9a62', horizon: '#ffd9a8' },
    fog: '#fbd0a0',
    fogNear: 90,
    fogFar: 720,
    sun: { color: '#ffd2a1', intensity: 2.3, dir: [-0.5, 0.35, -0.8] },
    hemi: { sky: '#8fb4ff', ground: '#6d5a52', intensity: 1.1 },
  },
  dusk: {
    sky: { top: '#262f8f', mid: '#8a55d6', horizon: '#f6b9cf' },
    fog: '#eab6d2',
    fogNear: 90,
    fogFar: 720,
    sun: { color: '#ffc4a8', intensity: 2.3, dir: [-0.5, 0.35, -0.8] },
    hemi: { sky: '#a090ff', ground: '#5e4a72', intensity: 1.15 },
  },
  alpine: {
    sky: { top: '#1f7be6', mid: '#7fc2ff', horizon: '#d6efff' },
    fog: '#cfe8fb',
    fogNear: 70,
    fogFar: 640,
    sun: { color: '#fff4dd', intensity: 2.6, dir: [0.6, 0.9, -0.4] },
    hemi: { sky: '#a7d3ff', ground: '#5b6b4e', intensity: 1.25 },
  },
  night: {
    sky: { top: '#050818', mid: '#161a56', horizon: '#34307a' },
    fog: '#2a2868',
    fogNear: 50,
    fogFar: 520,
    sun: { color: '#8fa6ff', intensity: 0.9, dir: [0.3, 0.6, -0.7] },
    hemi: { sky: '#5063b8', ground: '#1d1a3a', intensity: 1.0 },
    night: true,
  },
  dawn: {
    sky: { top: '#3b3a8f', mid: '#e0789a', horizon: '#ffd0a8' },
    fog: '#f2c4ae',
    fogNear: 70,
    fogFar: 640,
    sun: { color: '#ffd2b0', intensity: 2.4, dir: [0.4, 0.3, -0.85] },
    hemi: { sky: '#b09cff', ground: '#6a5a58', intensity: 1.15 },
  },
  day: {
    sky: { top: '#2a7be8', mid: '#8cc8ff', horizon: '#dff1ff' },
    fog: '#d6ecfb',
    fogNear: 100,
    fogFar: 760,
    sun: { color: '#ffffff', intensity: 2.6, dir: [0.3, 0.9, -0.4] },
    hemi: { sky: '#b0d4ff', ground: '#6a7a5a', intensity: 1.25 },
  },
  golden: {
    sky: { top: '#2a6bd6', mid: '#ffc56a', horizon: '#fff0c4' },
    fog: '#fbe6b8',
    fogNear: 100,
    fogFar: 800,
    sun: { color: '#fff0c8', intensity: 2.6, dir: [0.2, 0.5, -0.8] },
    hemi: { sky: '#a8c8ff', ground: '#7a6a50', intensity: 1.2 },
  },
  neon: {
    sky: { top: '#0a0630', mid: '#3d1a85', horizon: '#a03fb5' },
    fog: '#5a2a8e',
    fogNear: 50,
    fogFar: 540,
    sun: { color: '#c8a0ff', intensity: 0.9, dir: [-0.3, 0.5, -0.8] },
    hemi: { sky: '#7a60d8', ground: '#2a1a46', intensity: 1.0 },
    night: true,
  },
} satisfies Record<string, Theme>

export interface TrackDef {
  id: TrackId
  level: number
  name: string
  blurb: string
  difficulty: number // 1..5
  env: EnvKind
  night: boolean
  lanes: number
  laneWidth: number
  length: number
  checkpoints: number[]
  startTime: number
  bonusTime: number
  starTimes: [number, number] // time to finish for 3 stars, 2 stars
  trafficCount: number
  trafficSpeed: [number, number]
  obstacleCount: number
  coinPlan: { gap: [number, number]; size: [number, number]; sweep: number }
  seed: number
  centrifugal: number
  headings: CurveDef[]
  hills: CurveDef[]
  sky: Theme['sky']
  fog: string
  fogNear: number
  fogFar: number
  sun: Theme['sun']
  hemi: Theme['hemi']
}

interface LevelSpec {
  n: number
  name: string
  blurb: string
  difficulty: number
  env: EnvKind
  theme: keyof typeof THEMES
  lanes: number
  laneWidth: number
  length: number
  cps: number
  startTime: number
  bonusTime: number
  starTimes: [number, number]
  traffic: number
  trafficSpeed: [number, number]
  obstacles: number
  coinGap: [number, number]
  coinSize: [number, number]
  sweep: number
  centrifugal: number
  headings: CurveDef[]
  hills: CurveDef[]
}

function makeLevel(l: LevelSpec): TrackDef {
  const t: Theme = THEMES[l.theme]
  const cps = Array.from({ length: l.cps }, (_, i) => Math.round(((l.length * (i + 1)) / (l.cps + 1)) / 50) * 50)
  return {
    id: `level${l.n}` as TrackId,
    level: l.n,
    name: l.name,
    blurb: l.blurb,
    difficulty: l.difficulty,
    env: l.env,
    night: !!t.night,
    lanes: l.lanes,
    laneWidth: l.laneWidth,
    length: l.length,
    checkpoints: cps,
    startTime: l.startTime,
    bonusTime: l.bonusTime,
    starTimes: l.starTimes,
    trafficCount: l.traffic,
    trafficSpeed: l.trafficSpeed,
    obstacleCount: l.obstacles,
    coinPlan: { gap: l.coinGap, size: l.coinSize, sweep: l.sweep },
    seed: l.n * 11,
    centrifugal: l.centrifugal,
    headings: l.headings,
    hills: l.hills,
    sky: t.sky,
    fog: t.fog,
    fogNear: t.fogNear,
    fogFar: t.fogFar,
    sun: t.sun,
    hemi: t.hemi,
  }
}

export const LEVEL_LIST: TrackDef[] = [
  makeLevel({
    n: 1,
    name: 'Beginner Highway',
    blurb: 'Wide, gentle and quiet. Learn to steer, grab coins and use nitro.',
    difficulty: 1,
    env: 'highway',
    theme: 'sunset',
    lanes: 3,
    laneWidth: 4.2,
    length: 3200,
    cps: 3,
    startTime: 50,
    bonusTime: 20,
    starTimes: [64, 80],
    traffic: 5,
    trafficSpeed: [14, 24],
    obstacles: 0,
    coinGap: [70, 110],
    coinSize: [6, 9],
    sweep: 0.15,
    centrifugal: 0.15,
    headings: [
      { amp: 0.28, scale: 800, phase: 0.5 },
      { amp: 0.1, scale: 320, phase: 1.2 },
    ],
    hills: [{ amp: 4, scale: 600, phase: 0.3 }],
  }),
  makeLevel({
    n: 2,
    name: 'Mountain Road',
    blurb: 'A winding road up the mountain. Cones and a few slow cars to dodge.',
    difficulty: 2,
    env: 'mountain',
    theme: 'alpine',
    lanes: 3,
    laneWidth: 3.8,
    length: 3600,
    cps: 3,
    startTime: 48,
    bonusTime: 20,
    starTimes: [74, 92],
    traffic: 6,
    trafficSpeed: [16, 26],
    obstacles: 2,
    coinGap: [90, 140],
    coinSize: [5, 7],
    sweep: 0.4,
    centrifugal: 0.3,
    headings: [
      { amp: 0.55, scale: 420, phase: 0.2 },
      { amp: 0.25, scale: 190, phase: 2.0 },
      { amp: 0.08, scale: 95, phase: 0.6 },
    ],
    hills: [
      { amp: 22, scale: 450, phase: 0 },
      { amp: 8, scale: 160, phase: 1.4 },
    ],
  }),
  makeLevel({
    n: 3,
    name: 'City Traffic',
    blurb: 'Neon boulevard between glowing towers. Weave through busy traffic.',
    difficulty: 3,
    env: 'city',
    theme: 'dusk',
    lanes: 4,
    laneWidth: 3.6,
    length: 4000,
    cps: 3,
    startTime: 46,
    bonusTime: 18,
    starTimes: [78, 96],
    traffic: 12,
    trafficSpeed: [18, 32],
    obstacles: 3,
    coinGap: [100, 150],
    coinSize: [5, 7],
    sweep: 0.5,
    centrifugal: 0.28,
    headings: [
      { amp: 0.35, scale: 700, phase: 1.0 },
      { amp: 0.14, scale: 260, phase: 0.3 },
      { amp: 0.05, scale: 110, phase: 2.0 },
    ],
    hills: [
      { amp: 7, scale: 520, phase: 0.5 },
      { amp: 3, scale: 190, phase: 1.0 },
    ],
  }),
  makeLevel({
    n: 4,
    name: 'Night Highway',
    blurb: 'Dark highway lit by your headlights. Fast traffic and road works ahead.',
    difficulty: 3,
    env: 'highway',
    theme: 'night',
    lanes: 4,
    laneWidth: 3.7,
    length: 4400,
    cps: 4,
    startTime: 46,
    bonusTime: 18,
    starTimes: [84, 102],
    traffic: 11,
    trafficSpeed: [22, 36],
    obstacles: 3,
    coinGap: [100, 150],
    coinSize: [5, 8],
    sweep: 0.5,
    centrifugal: 0.3,
    headings: [
      { amp: 0.42, scale: 620, phase: 2.1 },
      { amp: 0.18, scale: 240, phase: 0.9 },
      { amp: 0.06, scale: 100, phase: 1.4 },
    ],
    hills: [
      { amp: 9, scale: 480, phase: 1.1 },
      { amp: 3, scale: 170, phase: 0.2 },
    ],
  }),
  makeLevel({
    n: 5,
    name: 'Sharp Mountain Turns',
    blurb: 'Tight hairpins at dawn. Brake into the bends and drift through them.',
    difficulty: 4,
    env: 'mountain',
    theme: 'dawn',
    lanes: 3,
    laneWidth: 3.5,
    length: 3800,
    cps: 4,
    startTime: 45,
    bonusTime: 22,
    starTimes: [82, 106],
    traffic: 7,
    trafficSpeed: [16, 28],
    obstacles: 4,
    coinGap: [110, 170],
    coinSize: [4, 6],
    sweep: 0.6,
    centrifugal: 0.5,
    headings: [
      { amp: 0.8, scale: 360, phase: 0.2 },
      { amp: 0.42, scale: 165, phase: 2.0 },
      { amp: 0.18, scale: 85, phase: 0.6 },
    ],
    hills: [
      { amp: 24, scale: 430, phase: 0 },
      { amp: 9, scale: 150, phase: 1.4 },
    ],
  }),
  makeLevel({
    n: 6,
    name: 'Heavy Traffic Challenge',
    blurb: 'A packed city road with trucks, vans and road works. Find the gaps.',
    difficulty: 4,
    env: 'city',
    theme: 'day',
    lanes: 4,
    laneWidth: 3.4,
    length: 4200,
    cps: 4,
    startTime: 45,
    bonusTime: 20,
    starTimes: [86, 106],
    traffic: 18,
    trafficSpeed: [20, 34],
    obstacles: 5,
    coinGap: [90, 140],
    coinSize: [5, 7],
    sweep: 0.6,
    centrifugal: 0.3,
    headings: [
      { amp: 0.3, scale: 560, phase: 3.0 },
      { amp: 0.16, scale: 230, phase: 1.7 },
      { amp: 0.06, scale: 100, phase: 0.4 },
    ],
    hills: [
      { amp: 6, scale: 480, phase: 2.0 },
      { amp: 2, scale: 170, phase: 0.4 },
    ],
  }),
  makeLevel({
    n: 7,
    name: 'High Speed Highway',
    blurb: 'Five fast lanes and long straights. Use nitro and keep your line.',
    difficulty: 4,
    env: 'highway',
    theme: 'golden',
    lanes: 5,
    laneWidth: 3.5,
    length: 6000,
    cps: 5,
    startTime: 45,
    bonusTime: 22,
    starTimes: [100, 120],
    traffic: 14,
    trafficSpeed: [28, 44],
    obstacles: 3,
    coinGap: [120, 180],
    coinSize: [6, 9],
    sweep: 0.3,
    centrifugal: 0.28,
    headings: [
      { amp: 0.3, scale: 900, phase: 0.4 },
      { amp: 0.12, scale: 340, phase: 2.2 },
      { amp: 0.04, scale: 130, phase: 1.0 },
    ],
    hills: [
      { amp: 8, scale: 700, phase: 0.2 },
      { amp: 3, scale: 230, phase: 1.0 },
    ],
  }),
  makeLevel({
    n: 8,
    name: 'Final Championship',
    blurb: 'The ultimate neon night race. Tight turns, heavy traffic and road works.',
    difficulty: 5,
    env: 'city',
    theme: 'neon',
    lanes: 4,
    laneWidth: 3.5,
    length: 6500,
    cps: 5,
    startTime: 45,
    bonusTime: 26,
    starTimes: [114, 136],
    traffic: 16,
    trafficSpeed: [22, 38],
    obstacles: 6,
    coinGap: [80, 130],
    coinSize: [5, 8],
    sweep: 0.7,
    centrifugal: 0.42,
    headings: [
      { amp: 0.5, scale: 520, phase: 0.7 },
      { amp: 0.28, scale: 210, phase: 2.5 },
      { amp: 0.1, scale: 95, phase: 1.3 },
    ],
    hills: [
      { amp: 10, scale: 560, phase: 0.9 },
      { amp: 4, scale: 180, phase: 0.4 },
    ],
  }),
]

export const TRACKS = Object.fromEntries(LEVEL_LIST.map((l) => [l.id, l])) as Record<TrackId, TrackDef>

export function levelById(id: TrackId): TrackDef {
  return TRACKS[id] ?? LEVEL_LIST[0]
}

/** A level is unlocked when it is level 1 or the previous level has been completed. */
export function isLevelUnlocked(levels: Partial<Record<TrackId, unknown>>, level: number): boolean {
  if (level <= 1) return true
  const prev = LEVEL_LIST[level - 2]
  return !!prev && !!levels[prev.id]
}

export function nextLevelOf(track: TrackDef): TrackDef | null {
  return LEVEL_LIST[track.level] ?? null
}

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
  const base = Math.round(progress * track.length * 0.02 * (0.9 + track.level * 0.1))
  const bonus = won ? 120 + stars * 80 : 0
  return base + bonus + pickups * 4 + coins * 4
}

export function scoreFor(track: TrackDef, won: boolean, time: number, stars: number, coins: number): number {
  if (!won) return coins * 25
  return stars * 1000 + coins * 25 + Math.max(0, Math.round((track.starTimes[1] - time) * 15))
}
