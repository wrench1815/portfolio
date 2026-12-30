// Light/dark switch. The mode lives on <html data-mode>; a head script (nuxt.config.ts) restores the
// saved choice before first paint. The change is an "event horizon" wipe: light spreads out of the
// toggle, dark collapses back into it, with a glowing ring on the edge. Needs the View Transitions API;
// elsewhere the mode just switches. Wipe styles live in tailwind.css (.theme-ring, ::view-transition-*).
const KEY = 'theme-mode'
const DURATION = 1000

let busy = false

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
  if (!origin || !document.startViewTransition) return apply()
  busy = true

  const { x, y } = origin
  // Farthest corner from the origin: the radius at which the circle covers the viewport.
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const grow = next === 'light'
  const ring = document.createElement('div')
  ring.className = 'theme-ring'
  ring.style.setProperty('--theme-x', `${x}px`)
  ring.style.setProperty('--theme-y', `${y}px`)

  // Read by the CSS that holds the new page at a zero-size circle until the animation starts.
  root.style.setProperty('--theme-x', `${x}px`)
  root.style.setProperty('--theme-y', `${y}px`)
  root.dataset.themeWipe = grow ? 'grow' : 'collapse'
  const transition = document.startViewTransition(() => {
    apply()
    document.body.append(ring)
  })

  // The root animation targets a pseudo-element by selector, so a finished fill:forwards animation
  // would stay attached and clip the next transition's layers. Cancel both when the wipe ends.
  let rootWipe: Animation | undefined

  transition.ready.then(() => {
    const timing: KeyframeAnimationOptions = {
      duration: DURATION,
      // Out: steady, so the old page stays visible outside the circle for the whole wipe (a fast
      // ease-out had the light covering most of the screen in the first quarter). In: slow then
      // falling away, like something pulled in.
      easing: grow ? 'cubic-bezier(0.4, 0.15, 0.35, 1)' : 'cubic-bezier(0.7, 0, 0.9, 0.4)',
      fill: 'forwards',
    }
    const from = grow ? 0 : radius
    const to = grow ? radius : 0
    const circle = (r: number) => `circle(${r}px at ${x}px ${y}px)`
    rootWipe = root.animate(
      { clipPath: [circle(from), circle(to)] },
      { ...timing, pseudoElement: grow ? '::view-transition-new(root)' : '::view-transition-old(root)' },
    )
    ring.animate({ '--theme-r': [`${from}px`, `${to}px`] }, timing)
  })

  transition.finished.finally(() => {
    rootWipe?.cancel()
    ring.remove()
    delete root.dataset.themeWipe
    root.style.removeProperty('--theme-x')
    root.style.removeProperty('--theme-y')
    busy = false
  })
}
