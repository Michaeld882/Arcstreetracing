import * as THREE from 'three'

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

export function canvasTexture(w: number, h: number, draw: Draw, repeat = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
  }
  tex.anisotropy = 4
  return tex
}

/** Stylised Arc mark: a bold open arc with an end dot. Placeholder drawing, not an official asset. */
export function drawArcMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, c1 = '#7cc4ff', c2 = '#2f6bff') {
  const g = ctx.createLinearGradient(cx - size, cy - size, cx + size, cy + size)
  g.addColorStop(0, c1)
  g.addColorStop(1, c2)
  ctx.save()
  ctx.strokeStyle = g
  ctx.fillStyle = g
  ctx.lineCap = 'round'
  ctx.lineWidth = size * 0.3
  ctx.beginPath()
  ctx.arc(cx, cy + size * 0.35, size * 0.78, Math.PI * 1.08, Math.PI * 1.92)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy + size * 0.42, size * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

const FONT = '"Arial Black", "Helvetica Neue", Impact, sans-serif'

export function makeAsphalt(lanes: number, edgeColor: string): THREE.CanvasTexture {
  const tex = canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#3a3e47'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 9000; i++) {
        const v = 40 + Math.random() * 40
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 8},0.35)`
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
      }
      // tyre wear lanes
      for (let l = 0; l < lanes; l++) {
        const cx = ((l + 0.5) / lanes) * w
        const g = ctx.createLinearGradient(cx - w / lanes / 2, 0, cx + w / lanes / 2, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(0.5, 'rgba(0,0,0,0.12)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - w / lanes / 2, 0, w / lanes, h)
      }
      // dashed lane lines (3 m dash in a 12 m tile)
      ctx.fillStyle = '#f2f4f8'
      for (let l = 1; l < lanes; l++) {
        const x = (l / lanes) * w
        ctx.fillRect(x - 4, 0, 8, h * 0.25)
      }
      // solid edge lines
      ctx.fillStyle = edgeColor
      ctx.fillRect(w * 0.014, 0, 9, h)
      ctx.fillRect(w * (1 - 0.014) - 9, 0, 9, h)
    },
    true,
  )
  return tex
}

export function makeBillboard(kind: 'logo' | 'tag' | 'wide'): THREE.CanvasTexture {
  const w = 1024
  const h = kind === 'wide' ? 256 : 512
  return canvasTexture(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    if (kind === 'tag') {
      g.addColorStop(0, '#1a1050')
      g.addColorStop(1, '#2f4fd0')
    } else if (kind === 'wide') {
      g.addColorStop(0, '#f4f8ff')
      g.addColorStop(1, '#cfe2ff')
    } else {
      g.addColorStop(0, '#2a1a86')
      g.addColorStop(0.55, '#5b4dff')
      g.addColorStop(1, '#2f8bff')
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.lineWidth = 10
    ctx.strokeRect(10, 10, w - 20, h - 20)
    if (kind === 'wide') {
      drawArcMark(ctx, 230, h / 2 - 20, 90)
      ctx.fillStyle = '#0b1d46'
      ctx.font = `900 150px ${FONT}`
      ctx.textBaseline = 'middle'
      ctx.fillText('ARC', 360, h / 2 + 4)
      ctx.font = `700 46px ${FONT}`
      ctx.fillStyle = '#2f6bff'
      ctx.fillText('BUILT ON ARC', 640, h / 2 + 4)
    } else if (kind === 'logo') {
      drawArcMark(ctx, w / 2, 190, 170, '#bfe3ff', '#ffffff')
      ctx.fillStyle = '#ffffff'
      ctx.font = `900 150px ${FONT}`
      ctx.textAlign = 'center'
      ctx.fillText('ARC', w / 2, 440)
    } else {
      drawArcMark(ctx, 220, h / 2 - 10, 110)
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'left'
      ctx.font = `900 96px ${FONT}`
      ctx.fillText('BUILT ON', 390, 210)
      ctx.font = `900 170px ${FONT}`
      ctx.fillStyle = '#7cc4ff'
      ctx.fillText('ARC', 390, 385)
    }
  })
}

export function makeBanner(title: string, sub: string, c1: string, c2: string): THREE.CanvasTexture {
  const w = 1024
  const h = 256
  return canvasTexture(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, c1)
    g.addColorStop(1, c2)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    for (let i = 0; i < 12; i++) ctx.fillRect(i * 100 - 30, 0, 36, h)
    drawArcMark(ctx, 120, h / 2 - 22, 66, '#ffffff', '#bfe3ff')
    ctx.fillStyle = '#ffffff'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = `900 112px ${FONT}`
    ctx.fillText(title, w / 2 + 70, h / 2 - 22)
    ctx.font = `700 44px ${FONT}`
    ctx.fillText(sub, w / 2 + 70, h / 2 + 70)
  })
}

export function makeChecker(): THREE.CanvasTexture {
  return canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const n = 8
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#0a0a0a' : '#ffffff'
          ctx.fillRect((x * w) / n, (y * h) / n, w / n, h / n)
        }
      }
    },
    true,
  )
}

export function makeSpeedSign(limit: string): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 256, 256)
    ctx.beginPath()
    ctx.arc(128, 128, 112, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.lineWidth = 22
    ctx.strokeStyle = '#d6202c'
    ctx.stroke()
    ctx.fillStyle = '#111'
    ctx.font = `900 108px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(limit, 128, 138)
  })
}

export function makeChevron(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#ffd400'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = '#111'
    ctx.lineWidth = 14
    ctx.strokeRect(7, 7, 242, 242)
    ctx.lineWidth = 34
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(80, 60)
    ctx.lineTo(180, 128)
    ctx.lineTo(80, 196)
    ctx.stroke()
  })
}

export function makeGantrySign(): THREE.CanvasTexture {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0b6b4a'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 10
    ctx.strokeRect(10, 10, w - 20, h - 20)
    drawArcMark(ctx, 170, h / 2 - 20, 80, '#ffffff', '#c8e6ff')
    ctx.fillStyle = '#ffffff'
    ctx.textBaseline = 'middle'
    ctx.font = `900 120px ${FONT}`
    ctx.fillText('ARC', 300, h / 2)
    ctx.font = `700 54px ${FONT}`
    ctx.fillText('NEXT EXIT', 620, h / 2 - 34)
    ctx.fillText('FAST LANE', 620, h / 2 + 34)
  })
}

export function makeWindowsPair(): { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const cols = 4
  const rows = 4
  const lit = Array.from({ length: cols * rows }, () => Math.random() < 0.5)
  const draw = (emit: boolean): Draw => (ctx, w, h) => {
    ctx.fillStyle = emit ? '#000000' : '#2a2f58'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const on = lit[y * cols + x]
        if (emit && !on) continue
        ctx.fillStyle = on ? (x % 2 ? '#ffd88a' : '#ffb3f0') : '#4a5590'
        ctx.fillRect((x * w) / cols + 5, (y * h) / rows + 6, w / cols - 10, h / rows - 12)
      }
    }
  }
  return {
    map: canvasTexture(128, 128, draw(false), true),
    emissive: canvasTexture(128, 128, draw(true), true),
  }
}

/** USDC-style collectible: blue disc, white ring, white dollar sign and side arcs. In-game art only. */
export function makeUsdcCoin(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w / 2, h / 2, w / 2)
    g.addColorStop(0, '#4b9bff')
    g.addColorStop(1, '#1f63c4')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2 - 16, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = 14
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, 82, Math.PI * 0.68, Math.PI * 1.32)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, 82, -Math.PI * 0.32, Math.PI * 0.32)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = `900 150px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('$', w / 2, h / 2 + 8)
  })
}

export function makeHangingBanner(): THREE.CanvasTexture {
  return canvasTexture(256, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#7a4cff')
    g.addColorStop(1, '#2f6bff')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = 8
    ctx.strokeRect(10, 10, w - 20, h - 20)
    drawArcMark(ctx, w / 2, 190, 90, '#ffffff', '#cfe2ff')
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = `900 84px ${FONT}`
    ctx.fillText('ARC', w / 2, 400)
    ctx.font = `700 30px ${FONT}`
    ctx.fillText('BUILT ON ARC', w / 2, 460)
  })
}

export function makeBlobShadow(): THREE.CanvasTexture {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(0,0,0,0.65)')
    g.addColorStop(0.6, 'rgba(0,0,0,0.3)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

export function makeSoftDot(): THREE.CanvasTexture {
  return canvasTexture(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

export function makeSkyTexture(top: string, mid: string, horizon: string, stars = false): THREE.CanvasTexture {
  const w = stars ? 1024 : 8
  return canvasTexture(w, stars ? 512 : 256, (ctx, cw, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, top)
    g.addColorStop(0.45, mid)
    g.addColorStop(0.5, horizon)
    g.addColorStop(1, horizon)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, cw, h)
    if (stars) {
      for (let i = 0; i < 260; i++) {
        const y = Math.random() * h * 0.42
        const a = 0.3 + Math.random() * 0.7 * (1 - y / (h * 0.42))
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`
        const r = Math.random() < 0.1 ? 2.2 : 1.2
        ctx.fillRect(Math.random() * cw, y, r, r)
      }
    }
  })
}

export function makeSunGlow(color: string): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.12, color)
    g.addColorStop(0.35, 'rgba(255,200,140,0.35)')
    g.addColorStop(1, 'rgba(255,200,140,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

export function makeStripes(): THREE.CanvasTexture {
  return canvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e4262d'
    for (let x = -h; x < w + h; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, h)
      ctx.lineTo(x + 16, h)
      ctx.lineTo(x + 16 + h, 0)
      ctx.lineTo(x + h, 0)
      ctx.closePath()
      ctx.fill()
    }
  })
}
