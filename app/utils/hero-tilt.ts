// Gyroscope input for touch devices: stands in for the cursor. x and y are in -1..1, like the
// pointer, and `on` is true once real readings arrive. Portrait only (landscape swaps the axes).
export const heroTilt = { x: 0, y: 0, on: false }
// iOS only: true while motion access has not been granted yet. A tap is required, so the page shows a prompt.
export const tiltNeedsTap = ref(false)

const RANGE = 25 // degrees of tilt that map to a full -1..1
const DEAD = 0.03 // about 0.75 degrees
let attached = false
let baseBeta: number | null = null
let askOnTap: (() => void) | undefined

const clamp = (v: number) => Math.max(-1, Math.min(1, v))

function onOrient(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return
  baseBeta ??= e.beta
  // Slow recentre, so holding the phone at a new angle still works after a while.
  baseBeta += (e.beta - baseBeta) * 0.0005
  // Dead zone: sensor noise at rest would otherwise keep every consumer redrawing 60 times a second.
  const nx = clamp(e.gamma / RANGE)
  const ny = clamp((e.beta - baseBeta) / RANGE)
  if (Math.abs(nx - heroTilt.x) > DEAD) heroTilt.x = nx
  if (Math.abs(ny - heroTilt.y) > DEAD) heroTilt.y = ny
  heroTilt.on = true
}

function attach() {
  if (attached) return
  attached = true
  window.addEventListener('deviceorientation', onOrient, { passive: true })
}

const askFn = () => (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission

// iOS: must run inside a tap (the page's "Tap to enable tilt" button, or any click).
export function enableHeroTilt() {
  const ask = askFn()
  if (typeof ask !== 'function') return
  if (askOnTap) window.removeEventListener('click', askOnTap)
  askOnTap = undefined
  tiltNeedsTap.value = false
  ask().then((r) => r === 'granted' && attach()).catch(() => {})
}

// Android Chrome: listening is enough (HTTPS only). iOS: Safari needs requestPermission() from a
// user gesture, so the page shows a prompt and any tap anywhere also asks.
export function startHeroTilt() {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return
  if (typeof askFn() !== 'function') return attach()
  tiltNeedsTap.value = true
  if (askOnTap) return
  askOnTap = enableHeroTilt
  window.addEventListener('click', askOnTap, { once: true })
}

export function stopHeroTilt() {
  if (askOnTap) window.removeEventListener('click', askOnTap)
  askOnTap = undefined
  tiltNeedsTap.value = false
  window.removeEventListener('deviceorientation', onOrient)
  attached = false
  baseBeta = null
  Object.assign(heroTilt, { x: 0, y: 0, on: false })
}
