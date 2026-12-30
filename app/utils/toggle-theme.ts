// Light/dark switch. The mode lives on <html data-mode>; a head script (nuxt.config.ts) restores the
// saved choice before first paint. The change is a hyperspace jump: stars fall into the toggle and
// stretch into streaks while the page darkens, a flash covers the mode flip, then they burst back out
// and thin to dots, revealing the new theme. The tunnel is one `ogl` fragment shader (shaders/warp-jump.ts)
// on a transparent canvas over the page; this file builds it once (warmThemeWipe, called on idle by
// ThemeToggle), drives its uniforms from a timeline and flips the mode under the flash.
// Until the canvas is ready, on touch devices, without WebGL2 and on machines that proved too slow, the
// mode just switches.
// The earlier squiggly-edge version is kept, unused, in toggle-theme-classic.ts.
import type { Mesh, Renderer } from 'ogl'

const KEY = 'theme-mode'
const SLOW_KEY = 'theme-wipe-slow' // set once the wipe stuttered here: every later toggle is instant
const SUCK = 720 // ms: the jump charges, stars fall in
const HOLD = 90 // ms: flash at full warp; the mode flips here
const EXIT = 950 // ms: stars burst out and thin to dots
const MAX_DPR = 1.5
// Slow-machine probe: ignore the first frames (the first pass always hitches), then take the median of
// the next ones, so a single hitch cannot trip it. Above SLOW_MS per frame (about 25 fps) the wipe is
// cut short and never offered again.
const PROBE_SKIP = 3
const PROBE_FRAMES = 7
const SLOW_MS = 40

interface Gfx {
  canvas: HTMLCanvasElement
  renderer: Renderer
  mesh: Mesh
  u: Record<'uRes' | 'uOrigin' | 'uTravel' | 'uDir' | 'uWarp' | 'uCover' | 'uFlash', { value: number | number[] }>
}

let gfx: Gfx | null = null
let warming = false
let busy = false

const wasSlow = () => {
  try {
    return localStorage.getItem(SLOW_KEY) === '1'
  } catch {
    return false
  }
}

// Picking an animation in the settings is an explicit retry: forget that this machine was too slow.
export const resetThemeWipeSlow = () => {
  try {
    localStorage.removeItem(SLOW_KEY)
  } catch {}
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Builds the overlay canvas and compiles the shader ahead of the first toggle, so it never hitches.
export async function warmThemeWipe() {
  if (gfx || warming || isTouch() || wasSlow()) return
  warming = true
  try {
    const [{ Renderer, Program, Mesh, Triangle }, { quadVertex }, { warpFragment }] = await Promise.all([
      import('ogl'),
      import('~/shaders/horizon'),
      import('~/shaders/warp-jump'),
    ])
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;display:none'
    const renderer = new Renderer({ canvas, webgl: 2, alpha: true, premultipliedAlpha: true, antialias: false, depth: false })
    if (!renderer.isWebgl2) return
    const u = {
      uRes: { value: [1, 1] },
      uOrigin: { value: [0, 0] },
      uTravel: { value: 0 },
      uDir: { value: -1 },
      uWarp: { value: 0 },
      uCover: { value: 0 },
      uFlash: { value: 0 },
    }
    const program = new Program(renderer.gl, { vertex: quadVertex, fragment: warpFragment, uniforms: u, depthTest: false, depthWrite: false })
    const mesh = new Mesh(renderer.gl, { geometry: new Triangle(renderer.gl), program, frustumCulled: false })
    renderer.setSize(1, 1)
    renderer.render({ scene: mesh }) // compiles the program now
    document.body.append(canvas)
    gfx = { canvas, renderer, mesh, u }
  } catch {
    // no WebGL2 or the shader failed: the switch stays instant
  } finally {
    warming = false
  }
}

export function toggleTheme(origin?: { x: number; y: number }) {
  const root = document.documentElement
  const next = root.dataset.mode === 'light' ? 'dark' : 'light'
  const apply = () => {
    root.dataset.mode = next
    try {
      localStorage.setItem(KEY, next)
    } catch {}
  }

  if (busy) return // a wipe is running; ignore the click
  // Phones and tablets (touch is the primary input) switch instantly: the wipe stutters there.
  if (!origin || !gfx || isTouch() || wasSlow()) return apply()
  busy = true

  const { canvas, renderer, mesh, u } = gfx
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  const w = innerWidth
  const h = innerHeight
  renderer.dpr = dpr
  renderer.setSize(w, h)
  u.uRes.value = [w * dpr, h * dpr]
  u.uOrigin.value = [origin.x * dpr, (h - origin.y) * dpr]
  u.uTravel.value = 0
  canvas.style.display = 'block'

  let swapped = false
  const dts: number[] = [] // frame times after the warm-up
  const slow = () => dts.length >= 3 && [...dts].sort((a, b) => a - b)[dts.length >> 1]! > SLOW_MS
  const end = () => {
    if (!swapped) apply() // never leave the page on the old mode
    if (slow()) {
      try {
        localStorage.setItem(SLOW_KEY, '1')
      } catch {}
    }
    canvas.style.display = 'none'
    busy = false
  }

  let t0 = 0
  let last = 0
  let n = 0
  const frame = (now: number) => {
    t0 ||= now
    const t = now - t0
    const dt = last ? Math.min(now - last, 50) / 1000 : 0
    if (last && ++n > PROBE_SKIP) {
      dts.push(now - last)
      if (dts.length === PROBE_FRAMES && slow()) return end()
    }
    last = now
    if (t >= SUCK + HOLD + EXIT) return end()

    let warp: number
    let cover: number
    let flash: number
    let dir: number
    if (t < SUCK) {
      const p = t / SUCK
      warp = p ** 1.6
      cover = smooth(0.3, 0.9, p)
      flash = smooth(0.86, 1, p)
      dir = -1
    } else {
      if (!swapped) {
        swapped = true
        apply() // under the flash
      }
      dir = 1
      flash = 1 - smooth(SUCK, SUCK + 260, t)
      if (t < SUCK + HOLD) {
        warp = 1
        cover = 1
      } else {
        const q = (t - SUCK - HOLD) / EXIT
        warp = (1 - q) ** 2.2
        cover = 1 - smooth(0.12, 0.7, q)
      }
    }
    u.uTravel.value = (u.uTravel.value as number) + dir * (0.25 + 5 * warp ** 1.5) * dt
    u.uDir.value = dir
    u.uWarp.value = warp
    u.uCover.value = cover
    u.uFlash.value = flash
    renderer.render({ scene: mesh })
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
