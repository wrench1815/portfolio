<script setup lang="ts">
import { gsap } from 'gsap'
import { Geometry, GPGPU, Mesh, Program, RenderTarget, Renderer, Triangle } from 'ogl'
import {
  blurFragment,
  compositeFragment,
  downFragment,
  fragment,
  particleFragment,
  particleVertex,
  quadVertex,
  simA,
  simB,
  simVertex,
  vertex,
} from '~/shaders/horizon'

// Quality tiers (landing-page.md section 8). Index 0 is best; the probe only ever steps down.
// bloom = bloom-buffer scale (0 = off). Particle textures are power of two, so 131k draws from a 512 grid.
const TIERS = [
  { dpr: 1.25, steps: 150, oct: 5, k: 1.0, particles: 262144, bloom: 0.5 },
  { dpr: 1.0, steps: 100, oct: 4, k: 1.35, particles: 131072, bloom: 0.25 },
  { dpr: 0.75, steps: 64, oct: 2, k: 2.0, particles: 65536, bloom: 0 },
]
const SLOW_MS = 22 // average frame time over a window that triggers a downgrade
const WINDOW = 45
const SIM_SPEED = 3.5 // sim time units per second
const CAM_D = 20 // must match CAM_D in the shader

// 'auto' probes and only steps down; a pinned quality fixes the tier and skips the probe.
// `still` renders one frame at the device's starting tier and then stops (the Off setting).
const props = withDefaults(
  defineProps<{ quality?: 'auto' | 'low' | 'medium' | 'high'; still?: boolean; hold?: boolean }>(),
  { quality: 'auto', still: false, hold: false },
)
const PINNED = { high: 0, medium: 1, low: 2 } as const
const STILL_MAX_MS = 300 // Auto only: if even one frame takes this long, give up on the shader
// Auto steps down high -> medium -> low -> still (one frame) -> off (the CSS poster, via this event).
// `live`: the canvas is fully visible, so the poster behind it can stop (true), or it faded out (false).
// `ready`: the first frame is drawn (or WebGL2 is missing and there will be none). While `hold` is true
// the canvas renders but stays hidden and the intro waits, so the loading screen can gate the reveal.
const emit = defineEmits<{ off: []; live: [boolean]; ready: [] }>()
// The tier in use (0 high .. 2 low), shared so the page backdrop (SpaceBackdrop.vue) follows it.
const heroTier = useState<number | null>('hero-tier', () => null)
// True while Auto holds a single frame (it gave up animating); the backdrop holds its own frame too.
const heroStilled = useState('hero-stilled', () => false)

const canvas = ref<HTMLCanvasElement>()

let cleanup = () => {}

onMounted(() => {
  const el = canvas.value
  const host = el?.parentElement
  if (!el || !host) return

  const renderer = new Renderer({
    canvas: el,
    webgl: 2,
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
  })
  // Without WebGL2 the CSS gradient on the host stays as the still frame.
  if (!renderer.isWebgl2) return emit('ready')
  const gl = renderer.gl
  // HDR bloom and the particle swarm need float render targets; without them the scene shader
  // finishes the image itself (no bloom, no particles).
  const hdrOK = !!gl.getExtension('EXT_color_buffer_float')

  const tri = new Triangle(gl)
  const fullscreen = (p: Program) => new Mesh(gl, { geometry: tri, program: p, frustumCulled: false })

  const program = new Program(gl, {
    vertex,
    fragment,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uRes: { value: [1, 1] },
      uCenter: { value: [0, 0] },
      uScale: { value: 1 },
      uTime: { value: 0 },
      uIntro: { value: 0 },
      uCam: { value: [0, 0.16] },
      uSteps: { value: TIERS[0]!.steps },
      uOct: { value: TIERS[0]!.oct },
      uStepK: { value: TIERS[0]!.k },
      uFinal: { value: hdrOK ? 0 : 1 },
    },
  })
  const u = program.uniforms
  const sceneMesh = fullscreen(program)

  // Phones and touch devices start Auto one tier down.
  const autoTier = () => (window.innerWidth < 768 || isTouch() ? 1 : 0)
  let pinned = props.quality !== 'auto' || props.still
  let tier = props.quality !== 'auto' ? PINNED[props.quality as keyof typeof PINNED] : autoTier()

  // --- HDR target, bloom chain, composite ------------------------------------------------------
  const rtOpts = {
    type: gl.HALF_FLOAT,
    format: gl.RGBA,
    internalFormat: gl.RGBA16F,
    minFilter: gl.LINEAR,
    depth: false,
  }
  let hdr: RenderTarget | undefined
  let bloomA: RenderTarget | undefined
  let bloomB: RenderTarget | undefined
  let downMesh: Mesh | undefined
  let blurMesh: Mesh | undefined
  let compMesh: Mesh | undefined
  let downU: Program['uniforms'] = {}
  let blurU: Program['uniforms'] = {}
  let compU: Program['uniforms'] = {}

  // --- Particle swarm --------------------------------------------------------------------------
  let gA: GPGPU | undefined
  let gB: GPGPU | undefined
  let simAU: Record<string, { value: unknown }> = {}
  let simBU: Record<string, { value: unknown }> = {}
  let pMesh: Mesh | undefined
  let pU: Program['uniforms'] = {}
  let pGeo: Geometry | undefined

  if (hdrOK) {
    hdr = new RenderTarget(gl, rtOpts)
    bloomA = new RenderTarget(gl, rtOpts)
    bloomB = new RenderTarget(gl, rtOpts)

    const mk = (frag: string, uniforms: Program['uniforms']) =>
      new Program(gl, { vertex: quadVertex, fragment: frag, depthTest: false, depthWrite: false, uniforms })
    const down = mk(downFragment, { tMap: { value: null }, uSize: { value: [1, 1] }, uThreshold: { value: 0.9 } })
    const blur = mk(blurFragment, { tMap: { value: null }, uSize: { value: [1, 1] }, uDir: { value: [1, 0] } })
    const comp = mk(compositeFragment, {
      tScene: { value: null },
      tBloom: { value: null },
      uRes: { value: [1, 1] },
      uTime: { value: 0 },
      uBloom: { value: 0.65 },
      uCenter: { value: [0, 0] },
      uScale: { value: 1 },
      uFringe: { value: 2 },
    })
    downU = down.uniforms
    blurU = blur.uniforms
    compU = comp.uniforms
    downMesh = fullscreen(down)
    blurMesh = fullscreen(blur)
    compMesh = fullscreen(comp)

    // Particles: a 512 grid unless we start on the lowest tier.
    const size = TIERS[tier]!.particles > 65536 ? 512 : 256
    const n = size * size
    const dataA = new Float32Array(n * 4)
    const dataB = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      const r = 3.4 + Math.pow(Math.random(), 0.75) * 8.6
      const cloud = Math.random() > 0.9
      const rr = cloud ? 6 + Math.random() * 11 : r
      dataA.set([rr, Math.random() * Math.PI * 2, (Math.random() - 0.5) * (cloud ? rr * 0.7 : 0.3), Math.random()], i * 4)
      const lc = Math.sqrt(0.5 * rr ** 3) / (rr - 1)
      dataB.set([0, lc * (0.9 + 0.1 * Math.random()), 0, Math.random() * 25], i * 4)
    }
    gA = new GPGPU(gl, { data: dataA, type: gl.FLOAT })
    gB = new GPGPU(gl, { data: dataB, type: gl.FLOAT })
    const passB = gB.addPass({
      vertex: simVertex,
      fragment: simB,
      uniforms: {
        tA: { value: gA.uniform.value },
        uTime: { value: 0 },
        uDt: { value: 0 },
        uDrag: { value: 0.012 },
        uMouse: { value: [0, 0, 0] },
        uMouseOn: { value: 0 },
      },
    })
    const passA = gA.addPass({
      vertex: simVertex,
      fragment: simA,
      uniforms: { tB: { value: gB.uniform.value }, uTime: { value: 0 }, uDt: { value: 0 } },
    })
    simBU = passB.uniforms
    simAU = passA.uniforms

    // Two vertices per particle: primary and secondary lensed image.
    const uvs = new Float32Array(n * 4)
    const img = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      const x = ((i % size) + 0.5) / size
      const y = (Math.floor(i / size) + 0.5) / size
      uvs.set([x, y, x, y], i * 4)
      img[i * 2 + 1] = 1
    }
    pGeo = new Geometry(gl, { aUv: { size: 2, data: uvs }, aImg: { size: 1, data: img } })
    const pProg = new Program(gl, {
      vertex: particleVertex,
      fragment: particleFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      cullFace: null,
      uniforms: {
        tA: { value: gA.uniform.value },
        tB: { value: gB.uniform.value },
        uRes: u.uRes!,
        uCenter: u.uCenter!,
        uScale: u.uScale!,
        uCam: u.uCam!,
        uIntro: u.uIntro!,
        uPx: { value: 1 },
        uGain: { value: 0.13 },
      },
    })
    pProg.setBlendFunc(gl.ONE, gl.ONE) // additive
    pU = pProg.uniforms
    pMesh = new Mesh(gl, { geometry: pGeo, program: pProg, mode: gl.POINTS, frustumCulled: false })
  }

  let cssW = 0
  let cssH = 0
  let cx = 0 // hole centre and scale in drawing-buffer px (current, with the fall-in applied), for cursor projection
  let cy = 0
  let baseCx = 0 // the same at rest, from the host layout
  let baseCy = 0
  let baseScale = 1
  let bw = 0
  let bh = 0
  let fallApplied = -1

  const applyTier = () => {
    const t = TIERS[tier]!
    heroTier.value = tier
    renderer.dpr = Math.min(window.devicePixelRatio || 1, t.dpr)
    u.uSteps!.value = t.steps
    u.uOct!.value = t.oct
    u.uStepK!.value = t.k
    if (pGeo) pGeo.setDrawRange(0, Math.min(t.particles, gA!.size * gA!.size) * 2)
    resize()
  }

  function resize() {
    if (!cssW || !cssH) return
    renderer.setSize(cssW, cssH)
    el!.style.width = '100%' // ogl pins the CSS size in px; the host controls it
    el!.style.height = '100%'
    bw = gl.drawingBufferWidth
    bh = gl.drawingBufferHeight
    // Hole position comes from the host's CSS vars, so the poster gradient and the canvas agree.
    const cs = getComputedStyle(host!)
    const hx = (parseFloat(cs.getPropertyValue('--hole-x')) || 72) / 100
    const hy = (parseFloat(cs.getPropertyValue('--hole-y')) || 42) / 100
    const hcx = hx * cssW
    // Disk outer edge (9 rs = tan 0.45 at the camera distance) must fit the host.
    const radius = Math.min(0.44 * cssH, 0.98 * Math.min(hcx, cssW - hcx))
    baseCx = hx * bw
    baseCy = (1 - hy) * bh
    baseScale = (radius * (bw / cssW)) / 0.45
    u.uRes!.value = [bw, bh]
    fallApplied = -1
    applyFall()
    if (hdr) {
      const bs = TIERS[tier]!.bloom
      hdr.setSize(bw, bh)
      compU.uRes!.value = [bw, bh]
      compU.uFringe!.value = 1.2 * (bw / cssW)
      pU.uPx!.value = bw / cssW
      if (bs > 0) {
        const w = Math.max(2, Math.round(bw * bs))
        const h = Math.max(2, Math.round(bh * bs))
        bloomA!.setSize(w, h)
        bloomB!.setSize(w, h)
      }
    }
  }

  // Scroll fall-in (heroFall.p, 0..1): a dive at the hole. The field of view narrows, the hole drifts to
  // the middle of the screen and the camera climbs a little, so the disk opens up as it grows.
  // Only recomputed when the scroll position changed.
  function applyFall() {
    const p = heroFall.p
    if (p === fallApplied || !bw) return
    fallApplied = p
    const f = p * p * (3 - 2 * p) // smoothstep
    cx = baseCx + (bw / 2 - baseCx) * f
    cy = baseCy + (bh / 2 - baseCy) * f
    const sc = baseScale * (1 + 3.2 * f * f)
    u.uCenter!.value = [cx, cy]
    u.uScale!.value = sc
    if (hdr) {
      compU.uCenter!.value = [cx, cy]
      compU.uScale!.value = sc
    }
  }

  // Pointer orbit (mouse only); touch gets the slow automatic drift below.
  const target = { x: 0, y: 0 }
  const cur = { x: 0, y: 0 }
  const ptr = { x: 0, y: 0, on: false }
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    target.x = (e.clientX / window.innerWidth - 0.5) * 2
    target.y = (e.clientY / window.innerHeight - 0.5) * 2
    ptr.x = e.clientX
    ptr.y = e.clientY
    ptr.on = true
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  // Ray from the camera through the pointer, intersected with the disk plane (y = 0).
  const cursorOnPlane = (yaw: number, pitch: number): [number, number, number] | null => {
    if (!ptr.on || !cssW) return null
    const rect = host.getBoundingClientRect()
    const k = gl.drawingBufferWidth / cssW
    const sc = u.uScale!.value as number
    const tx = ((ptr.x - rect.left) * k - cx) / sc
    const ty = ((rect.height - (ptr.y - rect.top)) * k - cy) / sc
    const cp = Math.cos(pitch)
    const ro = [CAM_D * Math.sin(yaw) * cp, CAM_D * Math.sin(pitch), CAM_D * Math.cos(yaw) * cp]
    const fw = ro.map((v) => -v / CAM_D)
    let rt = [fw[2]!, 0, -fw[0]!] // cross(fw, +y)
    const rl = Math.hypot(rt[0]!, rt[2]!)
    rt = rt.map((v) => v / rl)
    const up = [
      rt[1]! * fw[2]! - rt[2]! * fw[1]!,
      rt[2]! * fw[0]! - rt[0]! * fw[2]!,
      rt[0]! * fw[1]! - rt[1]! * fw[0]!,
    ]
    const dir = [0, 1, 2].map((i) => fw[i]! + tx * rt[i]! + ty * up[i]!)
    if (dir[1]! >= -1e-3) return null
    const s = -ro[1]! / dir[1]!
    return [ro[0]! + dir[0]! * s, 0, ro[2]! + dir[2]! * s]
  }

  const fullTargets = () => {
    // Scene and particles into the HDR target, then bloom, then composite to the canvas.
    renderer.render({ scene: sceneMesh, target: hdr! })
    renderer.render({ scene: pMesh!, target: hdr!, clear: false })
    const bs = TIERS[tier]!.bloom
    let bloom: RenderTarget = bloomA!
    if (bs > 0) {
      downU.tMap!.value = hdr!.texture
      downU.uSize!.value = [bloomA!.width, bloomA!.height]
      renderer.render({ scene: downMesh!, target: bloomA! })
      const sizeV = [bloomA!.width, bloomA!.height]
      blurU.uSize!.value = sizeV
      const spreads = bs >= 0.5 ? [1, 2.5] : [1.5]
      for (const s of spreads) {
        blurU.tMap!.value = bloomA!.texture
        blurU.uDir!.value = [s, 0]
        renderer.render({ scene: blurMesh!, target: bloomB! })
        blurU.tMap!.value = bloomB!.texture
        blurU.uDir!.value = [0, s]
        renderer.render({ scene: blurMesh!, target: bloomA! })
      }
      bloom = bloomA!
    }
    compU.tScene!.value = hdr!.texture
    compU.tBloom!.value = bloom.texture
    compU.uBloom!.value = bs > 0 ? 0.65 : 0
    renderer.render({ scene: compMesh! })
  }

  // Frame-time probe: average each window, step down a tier while it is too slow.
  let stilled = false // Auto gave up animating and holds one frame
  let frames = 0
  let acc = 0
  let skip = 8
  const frame = (time: number, dtMs: number) => {
    if (skip > 0) {
      skip--
    } else if (!pinned && !stilled) {
      acc += dtMs
      if (++frames === WINDOW) {
        if (acc / WINDOW > SLOW_MS) {
          if (tier < TIERS.length - 1) {
            tier++
            applyTier()
            skip = 8
          } else {
            toStill()
          }
        }
        frames = 0
        acc = 0
      }
    }
    // Gyroscope stands in for the cursor on touch devices.
    if (heroTilt.on) {
      target.x = heroTilt.x
      target.y = heroTilt.y
    }
    const k = 1 - Math.exp(-dtMs * 0.003)
    cur.x += (target.x - cur.x) * k
    cur.y += (target.y - cur.y) * k
    applyFall()
    const yaw = cur.x * 0.5 + 0.15 * Math.sin(time * 0.07)
    const pitch = 0.16 - cur.y * 0.1 + 0.025 * Math.sin(time * 0.11) + heroFall.p * 0.5
    u.uTime!.value = time
    u.uCam!.value = [yaw, pitch]

    if (!hdr) {
      renderer.render({ scene: sceneMesh })
      return
    }
    const dt = Math.min(dtMs / 1000, 0.033) * SIM_SPEED
    const m = cursorOnPlane(yaw, pitch)
    simBU.tA!.value = gA!.uniform.value
    simBU.uTime!.value = simAU.uTime!.value = time
    simBU.uDt!.value = simAU.uDt!.value = dt
    simBU.uMouse!.value = m ?? [0, 0, 0]
    simBU.uMouseOn!.value = m ? 1 : 0
    gB!.render()
    simAU.tB!.value = gB!.uniform.value
    gA!.render()
    pU.tA!.value = gA!.uniform.value
    pU.tB!.value = gB!.uniform.value
    fullTargets()
  }

  let announced = false
  const tick = (time: number, dtMs: number) => {
    frame(time, dtMs)
    if (announced) return
    announced = true
    gl.finish() // shaders compiled and the first frame is really on the GPU
    emit('ready')
    sync() // off-screen: this was the only frame wanted, stop the loop again
  }

  let running = false
  let onScreen = true
  // Still mode: one frame (the swarm is seeded spread out, so no warm-up), redrawn on resize only.
  const renderStill = () => tick(4, 16)
  // Lowest tier is still too slow: stop the loop and hold one frame. If that frame is itself very
  // slow, hand over to the poster.
  const toStill = () => {
    stilled = true
    heroStilled.value = true
    gsap.killTweensOf(u.uIntro)
    gsap.ticker.remove(tick)
    running = false
    u.uIntro!.value = 1
    const t0 = performance.now()
    renderStill()
    gl.finish()
    if (performance.now() - t0 > STILL_MAX_MS) emit('off')
  }
  const sync = () => {
    // Still mode draws one frame; tick() calls sync() after it, which must not start the loop.
    if (stilled || props.still) return
    // Off-screen it still draws until the first frame is out, so the loading screen never waits on a
    // hero that is scrolled out of view (a reload keeps the old scroll position).
    const want = ((onScreen && heroFall.p < 1) || !announced) && !document.hidden
    if (want && !running) {
      skip = 8
      gsap.ticker.add(tick)
    } else if (!want && running) {
      gsap.ticker.remove(tick)
    }
    running = want
  }

  // The quality setting changes the tier in place: no remount, so no new WebGL context, no stall and no
  // poster showing through (index.vue remounts only for Still, or when a Low start has a too small
  // particle grid for the new tier).
  watch(
    () => props.quality,
    (q) => {
      if (props.still) return
      pinned = q !== 'auto'
      tier = pinned ? PINNED[q as keyof typeof PINNED] : autoTier()
      frames = 0
      acc = 0
      skip = 8
      applyTier()
      if (stilled) {
        // Auto had given up animating; a new choice starts the loop again.
        stilled = false
        heroStilled.value = false
        sync()
      }
    },
  )

  const io = props.still
    ? undefined
    : new IntersectionObserver((entries) => {
        // Last entry wins: pinning the hero reparents it, which can queue "out" then "in" in one batch.
        onScreen = !!entries.at(-1)?.isIntersecting
        sync()
      })
  io?.observe(host)
  if (!props.still) {
    document.addEventListener('visibilitychange', sync)
    heroFall.sync = sync // the scroll fall-in stops the loop once the hero has faded out
  }

  const ro = new ResizeObserver(([entry]) => {
    const r = entry!.contentRect
    cssW = r.width
    cssH = r.height
    applyTier()
    if (props.still || stilled) renderStill()
  })
  ro.observe(host)

  // Context loss: drop back to the CSS poster.
  const onLost = (e: Event) => {
    e.preventDefault()
    gsap.ticker.remove(tick)
    running = false
    onScreen = false
    emit('live', false)
    gsap.to(el, { opacity: 0, duration: 0.3 })
  }
  el.addEventListener('webglcontextlost', onLost)

  // Intro: the canvas fades over the poster while the hole opens up (uIntro drives disk, glow, sky, swarm).
  if (props.still) u.uIntro!.value = 1
  let introStarted = false
  const startIntro = () => {
    introStarted = true
    gsap.to(el, { opacity: 1, duration: 1.4, ease: 'power1.out', onComplete: () => emit('live', true) })
    if (!props.still) gsap.to(u.uIntro!, { value: 1, duration: 3.4, ease: 'power2.out', delay: 0.2 })
  }
  if (!props.hold) startIntro()
  watch(() => props.hold, (h) => !h && !introStarted && startIntro())

  cleanup = () => {
    heroStilled.value = false
    gsap.ticker.remove(tick)
    gsap.killTweensOf([el, u.uIntro])
    io?.disconnect()
    ro.disconnect()
    document.removeEventListener('visibilitychange', sync)
    if (heroFall.sync === sync) heroFall.sync = undefined
    window.removeEventListener('pointermove', onPointer)
    el.removeEventListener('webglcontextlost', onLost)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
})

onBeforeUnmount(() => cleanup())
</script>

<template>
  <canvas ref="canvas" class="absolute inset-0 block size-full opacity-0" />
</template>
