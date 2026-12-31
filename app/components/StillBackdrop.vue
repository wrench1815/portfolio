<script setup lang="ts">
// The sky below the hero for the Still setting: three seamless tiles drawn once (skyTileFragment in
// shaders/horizon.ts), turned into images, and repeated by CSS over the whole page, so nothing is drawn
// again and no WebGL context stays alive. The nebula is soft, so it is drawn at half resolution and shown
// three times at different sizes and orientations (normal, mirrored, turned 180 deg), screen-blended: the
// copies have unrelated periods, so no blob recurs at a fixed spacing. The fine and big stars are their own
// transparent tiles at native size. Each layer drifts with the scroll at its own fraction (parallax) and
// shifts a little with the cursor. Dark mode only, like the live backdrop.
const emit = defineEmits<{ off: [] }>()

const TILE_NEB = 1024 // CSS px, the nebula tile (opaque, black where empty)
const NEB_RES = 0.5 // the nebula is drawn at this fraction of the tier's render scale; it is smooth
const TILE_FINE = 1024 // CSS px, the two fine star layers
const TILE_NEAR = 1280 // CSS px, the big stars; a different period, so the repeats do not line up
// Nebula copies: size factor (period = TILE_NEB * s), scroll fraction, opacity, orientation, cursor shift in px.
const NEB_LAYERS = [
  { s: 1, k: 0.12, o: 0.5, f: 'scale(1, 1)', shift: 2 },
  { s: 1.41, k: 0.22, o: 0.4, f: 'scale(-1, 1)', shift: 3 },
  { s: 1.9, k: 0.34, o: 0.3, f: 'scale(-1, -1)', shift: 4 },
]
const DRIFT_FINE = 0.3 // fraction of the scroll each layer follows (0 = fixed, 1 = moves with the page)
const DRIFT_NEAR = 0.6
const SHIFT_FINE = 6 // px the cursor moves each layer at the screen edge, opposite the pointer
const SHIFT_NEAR = 16
const SLOW_MS = 400 // a tile that takes this long to draw hands over to the CSS backdrop

const heroTier = useState<number | null>('hero-tier')
const DPR = [1, 0.75, 0.5] // render scale per tier, as the live backdrop
const octs = [3, 3, 2]

const root = ref<HTMLElement>()
const ready = ref(false)
const urls = ref<{ neb: string; fine: string; near: string }>()
let dead = false
let drift = () => {}
let point = (_e: PointerEvent) => {}
let leave = () => {}

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))

onMounted(async () => {
  const [{ Renderer, Program, Mesh, Triangle }, { quadVertex, skyTileFragment }] = await Promise.all([
    import('ogl'),
    import('~/shaders/horizon'),
  ])
  if (dead) return
  const tier = Math.min(heroTier.value ?? 1, DPR.length - 1)
  const canvas = document.createElement('canvas')
  const renderer = new Renderer({
    canvas,
    webgl: 2,
    alpha: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
    antialias: false,
    depth: false,
    dpr: Math.min(window.devicePixelRatio || 1, DPR[tier]!),
  })
  if (!renderer.isWebgl2) return emit('off')
  const gl = renderer.gl
  const dpr0 = renderer.dpr
  const u = {
    uRes: { value: [1, 1] },
    uTile: { value: TILE_FINE },
    uMode: { value: 0 },
    uOct: { value: octs[tier]! },
    uTime: { value: 4 }, // the frozen frame's time, as the hero's Still
    uCam: { value: [0, 0.16] },
  }
  const mesh = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, { vertex: quadVertex, fragment: skyTileFragment, uniforms: u, depthTest: false, depthWrite: false }),
    frustumCulled: false,
  })
  // Draws one tile (mode 0 nebula, 1 big stars, 2 fine stars) and returns it as a PNG, or null when it was too slow
  // or could not be encoded. `res` scales the render resolution; the image is shown at `size` CSS px either way.
  const tile = async (mode: number, size: number, res = 1) => {
    u.uMode.value = mode
    u.uTile.value = size
    renderer.dpr = dpr0 * res
    renderer.setSize(size, size)
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    const t0 = performance.now()
    renderer.render({ scene: mesh })
    gl.finish()
    if (performance.now() - t0 > SLOW_MS) return null
    return toBlob(canvas)
  }
  const neb = await tile(0, TILE_NEB, NEB_RES)
  const fine = neb && (await tile(2, TILE_FINE))
  const near = fine && (await tile(1, TILE_NEAR))
  gl.getExtension('WEBGL_lose_context')?.loseContext() // nothing more is drawn: free the context
  if (dead) return
  if (!neb || !fine || !near) return emit('off')
  urls.value = { neb: URL.createObjectURL(neb), fine: URL.createObjectURL(fine), near: URL.createObjectURL(near) }
  ready.value = true

  // --sy is the scroll in px; each layer's CSS turns it into its own offset (below).
  drift = () => root.value?.style.setProperty('--sy', String(Math.round(scrollY)))
  window.addEventListener('scroll', drift, { passive: true })
  drift()

  // Cursor: --mx and --my in -1..1 over the window; each layer's wrapper eases to its own shift (CSS transition).
  point = (e) => {
    if (e.pointerType === 'touch' || !root.value) return
    root.value.style.setProperty('--mx', String(((e.clientX / innerWidth) * 2 - 1).toFixed(3)))
    root.value.style.setProperty('--my', String(((e.clientY / innerHeight) * 2 - 1).toFixed(3)))
  }
  leave = () => {
    root.value?.style.setProperty('--mx', '0')
    root.value?.style.setProperty('--my', '0')
  }
  window.addEventListener('pointermove', point, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)
})
onBeforeUnmount(() => {
  dead = true
  window.removeEventListener('scroll', drift)
  window.removeEventListener('pointermove', point)
  document.documentElement.removeEventListener('pointerleave', leave)
  if (urls.value) Object.values(urls.value).forEach((url) => URL.revokeObjectURL(url))
})

// Back to front: the nebula copies, then the fine stars, then the big stars.
const layers = computed(() => {
  const url = urls.value
  if (!url) return []
  return [
    ...NEB_LAYERS.map((l, i) => ({ key: `neb${i}`, neb: true, url: url.neb, p: TILE_NEB * l.s, k: l.k, o: l.o, f: l.f, shift: l.shift })),
    { key: 'fine', neb: false, url: url.fine, p: TILE_FINE, k: DRIFT_FINE, o: 1, f: 'scale(1, 1)', shift: SHIFT_FINE },
    { key: 'near', neb: false, url: url.near, p: TILE_NEAR, k: DRIFT_NEAR, o: 1, f: 'scale(1, 1)', shift: SHIFT_NEAR },
  ]
})
</script>

<template>
  <div ref="root" class="still-backdrop" :class="{ 'is-on': ready }" aria-hidden="true">
    <div
      v-for="l in layers"
      :key="l.key"
      class="still-shift"
      :class="{ 'is-neb': l.neb }"
      :style="{ '--s': l.shift, opacity: l.o }"
    >
      <div
        class="still-layer"
        :style="{ '--p': l.p + 'px', '--k': l.k, '--f': l.f, backgroundImage: `url(${l.url})` }"
      />
    </div>
  </div>
</template>

<style>
.still-backdrop {
  position: fixed;
  inset: 0;
  z-index: -10;
  overflow: hidden;
  pointer-events: none;
  background: var(--sp-bg);
  opacity: 0;
  transition: opacity 1.2s ease-out;
}
.still-backdrop.is-on {
  opacity: 1;
}
/* The wrapper takes the cursor shift (eased by a transition, so it never lags the scroll) and reaches past the
   screen by more than the largest shift, so no edge shows. The layer inside keeps the scroll drift. The nebula
   copies are screen-blended over the page colour (black adds nothing), so overlapping copies add like light. */
.still-shift {
  position: absolute;
  inset: -40px;
  transform: translate3d(calc(var(--mx, 0) * var(--s) * -1px), calc(var(--my, 0) * var(--s) * -1px), 0);
  transition: transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
}
.still-shift.is-neb {
  mix-blend-mode: screen;
}
/* A layer reaches one tile above the screen. Its offset is the scroll times its fraction, taken modulo the
   tile height, so the wrap is a whole tile and never shows. --f mirrors or turns the layer (the tile is
   seamless, so a mirrored or turned copy still joins). Transform only: nothing repaints on scroll. */
.still-layer {
  position: absolute;
  inset: calc(var(--p) * -1) 0 0;
  background-size: var(--p) var(--p);
  background-repeat: repeat;
  transform: translate3d(0, mod(var(--sy, 0) * var(--k) * -1px, var(--p)), 0) var(--f, scale(1, 1));
  will-change: transform;
}
:root[data-mode='light'] .still-backdrop {
  display: none; /* dark mode only, as the live backdrop */
}
</style>
