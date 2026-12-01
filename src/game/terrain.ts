import type { TrackDef } from './data'
import { rgb } from './geometry'

export interface Off {
  off: number // metres beyond the road edge
  dy: number
  color: [number, number, number]
}

const o = (off: number, dy: number, hex: string): Off => ({ off, dy, color: rgb(hex) })

const GRAVEL = '#7a736a'

export function terrainProfile(track: TrackDef): { left: Off[]; right: Off[] } {
  if (track.env === 'highway') {
    const side = [
      o(0, 0, GRAVEL),
      o(2.6, -0.08, GRAVEL),
      o(3.6, -0.12, '#63ad3a'),
      o(35, -0.5, '#5aa23a'),
      o(80, -1.4, '#52963a'),
      o(150, -2.6, '#4b8837'),
    ]
    return { left: side, right: side }
  }
  if (track.env === 'city') {
    const side = [
      o(0, 0, '#8d8aa0'),
      o(2.6, -0.08, '#8d8aa0'),
      o(3.6, -0.12, '#56546e'),
      o(35, -0.5, '#4d4b66'),
      o(80, -1.4, '#454360'),
      o(150, -2.6, '#3c3a56'),
    ]
    return { left: side, right: side }
  }
  return {
    left: [
      o(0, 0, GRAVEL),
      o(2.6, -0.08, GRAVEL),
      o(5, 0.3, '#63a043'),
      o(14, 2.6, '#4f8f3b'),
      o(30, 10, '#4a7f3b'),
      o(55, 27, '#7b7d76'),
      o(85, 52, '#9a9da4'),
      o(110, 78, '#eef2f8'),
    ],
    right: [
      o(0, 0, GRAVEL),
      o(2.6, -0.08, GRAVEL),
      o(7, -1.3, '#63a043'),
      o(18, -9, '#4a8a3b'),
      o(40, -30, '#3f7440'),
      o(75, -58, '#35603c'),
      o(110, -82, '#2d5a49'),
    ],
  }
}

export function groundDy(profile: Off[], off: number): number {
  if (off <= 0) return 0
  for (let i = 1; i < profile.length; i++) {
    if (off <= profile[i].off) {
      const a = profile[i - 1]
      const b = profile[i]
      const t = (off - a.off) / (b.off - a.off)
      return a.dy + (b.dy - a.dy) * t
    }
  }
  return profile[profile.length - 1].dy
}
