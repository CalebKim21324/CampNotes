"use client"

import { useEffect, useRef } from "react"

/*
 * Page background: a topographic map that is slowly alive, as if drawn in the field. Contour lines drift as the terrain
 * shifts, every fifth one is a little stronger (an index contour, as on survey maps), survey marks sit on a fixed grid,
 * and the cursor raises a hill the lines ring around. The map scrolls slower than the page, so it reads as underneath.
 * Lines only: flat, no gradients, no glow. Reduced motion gets one still map.
 */

const CELL = 12 // px between height samples when tracing contours
const SCALE = 560 // px per noise unit: how broad the hills are
const STEP = 0.12 // height between contour lines
const INDEX = 5 // every fifth contour is an index contour
const HILL = { height: 0.5, radius: 120 }
const DRIFT = 0.03 // how fast the terrain changes, noise units per second
const PARALLAX = 0.25 // the map moves this much for every px the page scrolls
const MARK = 144 // px between survey marks
const FPS = 30

/** Edges of a grid cell as pairs to join, by which corners are above the level: top-left 8, top-right 4, bottom-right 2, bottom-left 1. Edges: 0 top, 1 right, 2 bottom, 3 left. */
const SEGMENTS = [[], [3, 2], [2, 1], [3, 1], [0, 1], [3, 0, 2, 1], [0, 2], [3, 0], [3, 0], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], []]

const GRAD = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]]

/** 3D simplex noise (Stefan Gustavson's public-domain algorithm), shuffled once per page load. Returns about -1 to 1. */
function simplex(random: () => number) {
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  const perm = new Uint8Array(512)
  const mod12 = new Uint8Array(512)
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255]
    mod12[i] = perm[i] % 12
  }
  const corner = (x: number, y: number, z: number, g: number) => {
    let t = 0.6 - x * x - y * y - z * z
    if (t < 0) return 0
    t *= t
    const v = GRAD[g]
    return t * t * (v[0] * x + v[1] * y + v[2] * z)
  }
  const F = 1 / 3
  const G = 1 / 6
  return (xin: number, yin: number, zin: number) => {
    const s = (xin + yin + zin) * F
    const i = Math.floor(xin + s)
    const j = Math.floor(yin + s)
    const k = Math.floor(zin + s)
    const t = (i + j + k) * G
    const x0 = xin - (i - t)
    const y0 = yin - (j - t)
    const z0 = zin - (k - t)
    let [i1, j1, k1, i2, j2, k2] = [0, 0, 0, 0, 0, 0]
    if (x0 >= y0) {
      if (y0 >= z0) [i1, j1, k1, i2, j2, k2] = [1, 0, 0, 1, 1, 0]
      else if (x0 >= z0) [i1, j1, k1, i2, j2, k2] = [1, 0, 0, 1, 0, 1]
      else [i1, j1, k1, i2, j2, k2] = [0, 0, 1, 1, 0, 1]
    } else if (y0 < z0) [i1, j1, k1, i2, j2, k2] = [0, 0, 1, 0, 1, 1]
    else if (x0 < z0) [i1, j1, k1, i2, j2, k2] = [0, 1, 0, 0, 1, 1]
    else [i1, j1, k1, i2, j2, k2] = [0, 1, 0, 1, 1, 0]
    const ii = i & 255
    const jj = j & 255
    const kk = k & 255
    return (
      32 *
      (corner(x0, y0, z0, mod12[ii + perm[jj + perm[kk]]]) +
        corner(x0 - i1 + G, y0 - j1 + G, z0 - k1 + G, mod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]]) +
        corner(x0 - i2 + 2 * G, y0 - j2 + 2 * G, z0 - k2 + 2 * G, mod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]]) +
        corner(x0 - 1 + 3 * G, y0 - 1 + 3 * G, z0 - 1 + 3 * G, mod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]]))
    )
  }
}

export default function Terrain() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current!
    const ctx = cv.getContext("2d")!
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    const noise = simplex(Math.random)

    let w = 0
    let h = 0
    let cell = CELL
    let cols = 0
    let rows = 0
    let heights = new Float32Array(0)
    const resize = () => {
      w = innerWidth
      h = innerHeight
      cell = w < 640 ? 16 : CELL
      const ratio = Math.min(devicePixelRatio, 2)
      cv.width = Math.round(w * ratio)
      cv.height = Math.round(h * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      cols = Math.ceil(w / cell) + 1
      rows = Math.ceil(h / cell) + 1
      heights = new Float32Array(cols * rows)
    }

    let color = ""
    let alpha = 0.14
    const readTheme = () => {
      color = getComputedStyle(cv).color
      alpha = document.documentElement.classList.contains("dark") ? 0.13 : 0.11
    }

    // The hill follows the mouse, rises when it moves in and sinks when it leaves.
    let pointer: { x: number; y: number } | null = null
    let hx = 0
    let hy = 0
    let lift = 0

    const draw = (time: number, scroll: number) => {
      const z = time * DRIFT
      const offset = scroll * PARALLAX
      const spread = 2 * HILL.radius * HILL.radius
      for (let j = 0; j < rows; j++) {
        const y = j * cell
        const fy = (y + offset) / SCALE
        for (let i = 0; i < cols; i++) {
          const x = i * cell
          const fx = x / SCALE
          let v = noise(fx, fy, z) * 0.72 + noise(fx * 2.3 + 31, fy * 2.3 + 17, z * 1.6) * 0.28
          if (lift > 0.002) {
            const dx = x - hx
            const dy = y - hy
            v += lift * HILL.height * Math.exp(-(dx * dx + dy * dy) / spread)
          }
          heights[j * cols + i] = v
        }
      }

      const minor = new Path2D()
      const major = new Path2D()
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = heights[j * cols + i]
          const b = heights[j * cols + i + 1]
          const c = heights[(j + 1) * cols + i + 1]
          const d = heights[(j + 1) * cols + i]
          const lo = Math.min(a, b, c, d)
          const hi = Math.max(a, b, c, d)
          const x0 = i * cell
          const y0 = j * cell
          for (let k = Math.ceil(lo / STEP); k * STEP <= hi; k++) {
            const level = k * STEP
            const edges = SEGMENTS[(a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)]
            if (!edges.length) continue
            const path = k % INDEX === 0 ? major : minor
            const ex = (e: number) => (e === 0 ? x0 + (cell * (level - a)) / (b - a) : e === 1 ? x0 + cell : e === 2 ? x0 + (cell * (level - d)) / (c - d) : x0)
            const ey = (e: number) => (e === 0 ? y0 : e === 1 ? y0 + (cell * (level - b)) / (c - b) : e === 2 ? y0 + cell : y0 + (cell * (level - a)) / (d - a))
            for (let s = 0; s < edges.length; s += 2) {
              path.moveTo(ex(edges[s]), ey(edges[s]))
              path.lineTo(ex(edges[s + 1]), ey(edges[s + 1]))
            }
          }
        }
      }

      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = color
      ctx.lineWidth = 1
      ctx.globalAlpha = alpha
      ctx.stroke(minor)
      ctx.lineWidth = 1.4
      ctx.globalAlpha = alpha * 2
      ctx.stroke(major)

      // Survey marks: small crosses on a grid that scrolls with the map.
      const marks = new Path2D()
      const shift = -(offset % MARK)
      for (let y = shift + MARK / 2; y < h + MARK; y += MARK) {
        for (let x = MARK / 2; x < w; x += MARK) {
          marks.moveTo(x - 3.5, y)
          marks.lineTo(x + 3.5, y)
          marks.moveTo(x, y - 3.5)
          marks.lineTo(x, y + 3.5)
        }
      }
      ctx.lineWidth = 1
      ctx.globalAlpha = alpha * 1.4
      ctx.stroke(marks)
      ctx.globalAlpha = 1
    }

    let frame = 0
    let last = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (last && now - last < 1000 / FPS - 2) return
      const dt = last ? Math.min(now - last, 100) / 1000 : 0
      last = now
      if (pointer) {
        if (lift < 0.01) [hx, hy] = [pointer.x, pointer.y]
        const follow = 1 - Math.exp(-dt * 6)
        hx += (pointer.x - hx) * follow
        hy += (pointer.y - hy) * follow
      }
      lift += ((pointer ? 1 : 0) - lift) * (1 - Math.exp(-dt * 2.5))
      draw(now / 1000, scrollY)
    }

    // Still: one map at a fixed moment, redrawn only when the size or theme changes.
    const render = () => {
      cancelAnimationFrame(frame)
      last = 0
      if (still.matches) {
        lift = 0
        draw(40, 0)
      } else frame = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer = { x: e.clientX, y: e.clientY }
    }
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) pointer = null
    }
    const onResize = () => {
      resize()
      if (still.matches) draw(40, 0)
    }
    const theme = new MutationObserver(() => {
      readTheme()
      if (still.matches) draw(40, 0)
    })

    resize()
    readTheme()
    render()
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    still.addEventListener("change", render)
    addEventListener("resize", onResize)
    addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("mouseout", onOut)
    return () => {
      cancelAnimationFrame(frame)
      theme.disconnect()
      still.removeEventListener("change", render)
      removeEventListener("resize", onResize)
      removeEventListener("pointermove", onMove)
      document.removeEventListener("mouseout", onOut)
    }
  }, [])

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full text-brush" />
}
