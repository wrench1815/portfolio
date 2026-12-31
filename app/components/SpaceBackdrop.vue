<script setup lang="ts">
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// The page behind the sections below the hero (shader mode, dark mode): the hero's own sky, drawn live
// with the hero's camera sway and star twinkle, so it reads as the same space. It draws on a ticker
// callback only while it is on screen (from About entering the viewport on), at the display's frame rate (so
// the stars keep pace with the smooth scroll); the WebGL context lives as long as the backdrop does. The sky
// leans toward the cursor like the hero's, bends the stars around the cursor like a small black hole, and
// tilts a little with the scroll, the moving star layer by its own amount (parallax).
//
// Quality follows the setting like the hero does (backdrop-quality-plan.md). High, Medium and Low use the
// hero's tier (shared state, see HorizonHero.vue); Auto starts at the hero's tier and steps down on its own
// frame-time probe, since the hero stops drawing once the fall-in is over; Still draws one frame at rest.
// If even that frame is very slow, the page falls back to the CSS backdrop (`off`).
const props = defineProps<{ quality: 'still' | 'auto' | 'low' | 'medium' | 'high' }>()
const emit = defineEmits<{ off: [] }>()

// High is the backdrop's full look; Low drops the finest star layer (oct 2) and the cursor lens.
const TIERS = [
  { dpr: 1, oct: 3, lens: true },
  { dpr: 0.75, oct: 3, lens: true },
  { dpr: 0.5, oct: 2, lens: false },
]
const SLOW_MS = 22 // the hero's probe: average frame time over a window that triggers a step down
const WINDOW = 45
const STILL_MAX_MS = 300 // a held frame this slow hands over to the CSS backdrop

const heroTier = useState<number | null>('hero-tier')
const heroStilled = useState('hero-stilled', () => false)
const own = ref(0) // Auto: the backdrop's own step, beyond the hero's
const ownStill = ref(false)
const auto = computed(() => props.quality === 'auto')
const still = computed(() => props.quality === 'still' || heroStilled.value || ownStill.value)
const tierIdx = computed(() => {
  const h = heroTier.value ?? 1 // no hero tier yet: medium
  return auto.value ? Math.max(h, own.value) : h
})
const tierNow = () => TIERS[tierIdx.value]!
const SCROLL_TILT = 0.06 // fraction of the scroll the nebula and the whole sky follow; the star layer adds its own

const el = ref<HTMLCanvasElement>()
const target = { x: 0, y: 0 } // cursor, -1..1, as in the hero
const cur = { x: 0, y: 0 }
const ptr = { x: 0, y: 0, on: false, px: 0, py: 0, k: 0 } // cursor in px, and the eased lens state
const on = ref(false)
let st: ScrollTrigger | undefined
let stop = () => {}
let dead = false

onMounted(async () => {
  const canvas = el.value
  if (!canvas) return
  const [{ Renderer, Program, Mesh, Triangle }, { quadVertex, skyLiveFragment }] = await Promise.all([
    import('ogl'),
    import('~/shaders/horizon'),
  ])
  if (dead) return
  const renderer = new Renderer({ canvas, webgl: 2, alpha: false, antialias: false, depth: false, dpr: tierNow().dpr })
  if (!renderer.isWebgl2) return emit('off')
  const gl = renderer.gl
  const u = {
    uRes: { value: [1, 1] },
    uScale: { value: 1 },
    uTime: { value: 0 },
    uOct: { value: tierNow().oct },
    uCam: { value: [0, 0.16] },
    uMouse: { value: [0, 0] },
    uLens: { value: 0 },
    uPar: { value: 0 },
  }
  const mesh = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, { vertex: quadVertex, fragment: skyLiveFragment, uniforms: u, depthTest: false, depthWrite: false }),
    frustumCulled: false,
  })
  // Still: one frame with the camera at rest, as the hero's Still (time 4, no cursor, no scroll).
  const drawStill = () => {
    u.uTime.value = 4
    u.uLens.value = 0
    u.uPar.value = 0
    u.uCam.value = [0.15 * Math.sin(4 * 0.07), 0.16 + 0.025 * Math.sin(4 * 0.11)]
    renderer.render({ scene: mesh })
  }
  const fit = () => {
    renderer.dpr = Math.min(window.devicePixelRatio || 1, tierNow().dpr)
    u.uOct.value = tierNow().oct
    renderer.setSize(innerWidth, innerHeight)
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    u.uScale.value = gl.drawingBufferHeight * 0.98
    if (still.value) drawStill() // resizing clears the canvas and nothing else redraws it
  }
  fit()
  const onPointer = (e: PointerEvent) => {
    ptr.on = e.pointerType !== 'touch'
    ptr.x = e.clientX
    ptr.y = e.clientY
    target.x = (e.clientX / innerWidth - 0.5) * 2
    target.y = (e.clientY / innerHeight - 0.5) * 2
  }
  // Auto: frame-time probe as the hero's. The hero's own probe cannot see the backdrop, because the hero
  // stops drawing once the fall-in is over.
  let skip = 8
  let frames = 0
  let acc = 0
  const toStill = () => {
    ownStill.value = true
    gsap.ticker.remove(tick)
    const t0 = performance.now()
    drawStill()
    gl.finish()
    if (performance.now() - t0 > STILL_MAX_MS) emit('off')
  }
  const probe = (dtMs: number) => {
    if (skip > 0) return void skip--
    acc += dtMs
    if (++frames < WINDOW) return
    const slow = acc / WINDOW > SLOW_MS
    frames = 0
    acc = 0
    if (!slow) return
    skip = 8
    if (tierIdx.value < TIERS.length - 1) own.value = tierIdx.value + 1
    else toStill()
  }
  let last = -1
  const tick = (time: number) => {
    const dt = time - last
    last = time
    if (document.documentElement.dataset.mode === 'light') return
    if (auto.value) probe(dt * 1000)
    if (heroTilt.on) {
      target.x = heroTilt.x
      target.y = heroTilt.y
    }
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3) // the hero's ease, in seconds
    cur.x += (target.x - cur.x) * k
    cur.y += (target.y - cur.y) * k
    // The lens follows the cursor with a little drag and fades in when it moves, out when it leaves.
    const f = 1 - Math.exp(-Math.min(dt, 0.1) * 14)
    ptr.px += (ptr.x - ptr.px) * f
    ptr.py += (ptr.y - ptr.py) * f
    ptr.k += ((ptr.on ? 1 : 0) - ptr.k) * (1 - Math.exp(-Math.min(dt, 0.1) * 6))
    const sx = gl.drawingBufferWidth / innerWidth
    u.uMouse.value = [ptr.px * sx, gl.drawingBufferHeight - ptr.py * sx]
    u.uLens.value = tierNow().lens ? ptr.k : 0
    u.uPar.value = scrollY / innerHeight
    u.uTime.value = time
    u.uCam.value = [
      cur.x * 0.5 + 0.15 * Math.sin(time * 0.07),
      0.16 - cur.y * 0.1 + 0.025 * Math.sin(time * 0.11) + (scrollY * SCROLL_TILT) / innerHeight,
    ]
    renderer.render({ scene: mesh })
  }
  // The loop runs only while the backdrop is on screen and not holding a frame.
  const syncLoop = () => {
    gsap.ticker.remove(tick)
    if (still.value) return drawStill()
    if (!on.value) return
    last = -1
    skip = 8
    frames = 0
    acc = 0
    gsap.ticker.add(tick)
  }
  st = ScrollTrigger.create({
    trigger: '#about',
    start: 'top bottom',
    end: () => ScrollTrigger.maxScroll(window) + 1000, // past the page end: the footer height can change
    invalidateOnRefresh: true,
    onToggle: (self) => {
      on.value = self.isActive
      syncLoop()
    },
  })
  window.addEventListener('resize', fit)
  const stopTier = watch(tierIdx, fit)
  const stopStill = watch(still, syncLoop)
  // A new quality choice starts Auto again from the hero's tier.
  const stopQuality = watch(
    () => props.quality,
    () => {
      own.value = 0
      ownStill.value = false
      skip = 8
      frames = 0
      acc = 0
    },
  )
  const onLeave = () => (ptr.on = false)
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  stop = () => {
    window.removeEventListener('resize', fit)
    stopTier()
    stopStill()
    stopQuality()
    window.removeEventListener('pointermove', onPointer)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    gsap.ticker.remove(tick)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
})
onBeforeUnmount(() => {
  dead = true
  st?.kill()
  stop()
})
</script>

<template>
  <canvas ref="el" class="space-backdrop" :class="{ 'is-on': on }" aria-hidden="true" />
</template>

<style>
.space-backdrop {
  position: fixed;
  inset: 0;
  z-index: -10;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.2s ease-out;
}
.space-backdrop.is-on {
  opacity: 1;
}
:root[data-mode='light'] .space-backdrop {
  display: none; /* dark mode only for now */
}
</style>
