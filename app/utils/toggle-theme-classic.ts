// Ring wipe (squiggly polygon edge), the "Ring wipe" choice in the settings panel (ThemeToggle routes to
// it). The default is toggle-theme.ts. Its styles are the "classic" block in tailwind.css.
// Light/dark switch. The mode lives on <html data-mode>; a head script (nuxt.config.ts) restores the
// saved choice before first paint. The change is an "event horizon" wipe: light spreads out of the
// toggle, dark collapses back into it, with a glowing, squiggly edge. Needs the View Transitions API;
// elsewhere, on touch devices and on machines that proved too slow for it, the mode just switches.
// Wipe styles live in tailwind.css (.theme-ring, ::view-transition-*).
const KEY = 'theme-mode'
const SLOW_KEY = 'theme-wipe-slow' // set once the wipe stuttered here: every later toggle is instant
const DURATION = 1000
const POINTS = 160 // polygon resolution of the edge
const WAVE = 38 // peak wobble of the edge, px
// Slow-machine probe: ignore the first frames (building the snapshot always hitches), then take the median
// of the next ones, so a single hitch cannot trip it. Short enough to finish inside the wipe even at
// 10 fps. Above SLOW_MS per frame (about 25 fps) the wipe is cut short and never offered again.
const PROBE_SKIP = 3
const PROBE_FRAMES = 7
const SLOW_MS = 40

let busy = false

// Radius of the edge at angle a: the base radius plus a few drifting sine waves. The wobble grows
// with the radius so the wipe starts and ends as a clean point.
function edgeRadius(r: number, a: number, t: number) {
  const amp = Math.min(WAVE, r * 0.2)
  const w = 0.55 * Math.sin(7 * a + 4 * t) + 0.3 * Math.sin(13 * a - 5 * t + 1.7) + 0.15 * Math.sin(23 * a + 7 * t)
  return Math.max(0, r + amp * w)
}

export function toggleThemeClassic(origin?: { x: number; y: number }) {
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
  const wasSlow = () => {
    try {
      return localStorage.getItem(SLOW_KEY) === '1'
    } catch {
      return false
    }
  }
  if (!origin || !document.startViewTransition || isTouch() || wasSlow()) return apply()
  busy = true

  const { x, y } = origin
  // Farthest corner from the origin, plus the wobble: the radius at which the edge covers the viewport.
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + WAVE * 1.1
  const grow = next === 'light'
  const NS = 'http://www.w3.org/2000/svg'
  const ring = document.createElement('div')
  ring.className = 'theme-ring'
  const svg = document.createElementNS(NS, 'svg')
  const paths = ['glow', 'mid', 'core'].map((cls) => {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('class', cls)
    svg.append(p)
    return p
  })
  ring.append(svg)

  // Read by the CSS that holds the new page at a zero-size circle until the first frame is drawn.
  root.style.setProperty('--theme-x', `${x}px`)
  root.style.setProperty('--theme-y', `${y}px`)
  root.dataset.themeWipe = grow ? 'grow' : 'collapse'
  const transition = document.startViewTransition(() => {
    apply()
    document.body.append(ring)
  })

  let raf = 0
  const dts: number[] = [] // frame times after the warm-up
  const slow = () => dts.length >= 3 && [...dts].sort((a, b) => a - b)[dts.length >> 1]! > SLOW_MS
  const remember = () => {
    try {
      localStorage.setItem(SLOW_KEY, '1')
    } catch {}
  }
  transition.ready.then(() => {
    const from = grow ? 0 : radius
    const to = grow ? radius : 0
    // The browser ends a view transition as soon as no animation targets its pseudo-elements. Our
    // wipe is drawn by hand, so keep the transition alive for its full length with a no-op one
    // (no fill, so nothing stays attached afterwards).
    root.animate({ opacity: [1, 1] }, { duration: DURATION, pseudoElement: '::view-transition-group(root)' })
    // Drives the radius with the browser's own easing; each frame reads it back to shape the edge.
    ring.animate(
      { '--theme-r': [`${from}px`, `${to}px`] },
      {
        duration: DURATION,
        // Out: steady, so the old page stays visible outside the edge for the whole wipe. In: slow
        // then falling away, like something pulled in.
        easing: grow ? 'cubic-bezier(0.4, 0.15, 0.35, 1)' : 'cubic-bezier(0.7, 0, 0.9, 0.4)',
        fill: 'forwards',
      },
    )
    let last = 0
    let n = 0
    const frame = () => {
      const now = performance.now()
      if (last && ++n > PROBE_SKIP) {
        dts.push(now - last)
        if (dts.length === PROBE_FRAMES && slow()) {
          remember()
          return transition.skipTransition() // the page is already switched; this drops the animation
        }
      }
      last = now
      const r = parseFloat(getComputedStyle(ring).getPropertyValue('--theme-r')) || 0
      const t = performance.now() / 1000
      let d = ''
      for (let i = 0; i < POINTS; i++) {
        const a = (i / POINTS) * Math.PI * 2
        const e = edgeRadius(r, a, t)
        d += `${i ? 'L' : 'M'}${(x + e * Math.cos(a)).toFixed(1)} ${(y + e * Math.sin(a)).toFixed(1)}`
      }
      d += 'Z'
      paths.forEach((p) => p.setAttribute('d', d))
      // The same outline clips the page: the new one growing, the old one shrinking.
      root.style.setProperty('--theme-clip', `path('${d}')`)
      raf = requestAnimationFrame(frame)
    }
    frame()
  })

  transition.finished.finally(() => {
    cancelAnimationFrame(raf)
    if (slow()) remember() // so slow that the wipe ended before the probe had its full sample
    ring.remove()
    delete root.dataset.themeWipe
    for (const v of ['--theme-x', '--theme-y', '--theme-clip']) root.style.removeProperty(v)
    busy = false
  })
}
