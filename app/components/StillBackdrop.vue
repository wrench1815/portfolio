<script setup lang="ts">
// The sky below the hero for the Still setting: two seamless tiles drawn once (skyTileFragment in
// shaders/horizon.ts), turned into images, and repeated by CSS over the whole page, so nothing is drawn
// again and no WebGL context stays alive. The layers drift with the scroll at different fractions of it
// (parallax): the base (nebula, fine stars) slowly, the big stars faster. Cost: one draw of about 2.6 MP.
// Tiles are seamless, so the pattern only repeats every TILE_* px. Dark mode only, like the live backdrop.
const emit = defineEmits<{ off: [] }>()

const TILE_BASE = 1024 // CSS px, one tile of the opaque base (nebula and fine stars)
const TILE_NEAR = 1280 // CSS px, one tile of the big stars; a different period, so the repeats do not line up
const DRIFT_BASE = 0.3 // fraction of the scroll each layer follows (0 = fixed, 1 = moves with the page)
const DRIFT_NEAR = 0.6
const SLOW_MS = 400 // a tile that takes this long to draw hands over to the CSS backdrop

const heroTier = useState<number | null>('hero-tier')
const DPR = [1, 0.75, 0.5] // render scale per tier, as the live backdrop
const octs = [3, 3, 2]

const root = ref<HTMLElement>()
const ready = ref(false)
const urls = ref<{ base: string; near: string }>()
let dead = false
let drift = () => {}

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
  const u = {
    uRes: { value: [1, 1] },
    uTile: { value: TILE_BASE },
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
  // Draws one tile and returns it as a PNG, or null when it was too slow or could not be encoded.
  const tile = async (mode: number, size: number) => {
    u.uMode.value = mode
    u.uTile.value = size
    renderer.setSize(size, size)
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    const t0 = performance.now()
    renderer.render({ scene: mesh })
    gl.finish()
    if (performance.now() - t0 > SLOW_MS) return null
    return toBlob(canvas)
  }
  const base = await tile(0, TILE_BASE)
  const near = base && (await tile(1, TILE_NEAR))
  gl.getExtension('WEBGL_lose_context')?.loseContext() // nothing more is drawn: free the context
  if (dead) return
  if (!base || !near) return emit('off')
  urls.value = { base: URL.createObjectURL(base), near: URL.createObjectURL(near) }
  ready.value = true

  // --sy is the scroll in px; each layer's CSS turns it into its own offset (below).
  drift = () => root.value?.style.setProperty('--sy', String(Math.round(scrollY)))
  window.addEventListener('scroll', drift, { passive: true })
  drift()
})
onBeforeUnmount(() => {
  dead = true
  window.removeEventListener('scroll', drift)
  if (urls.value) {
    URL.revokeObjectURL(urls.value.base)
    URL.revokeObjectURL(urls.value.near)
  }
})
</script>

<template>
  <div ref="root" class="still-backdrop" :class="{ 'is-on': ready }" aria-hidden="true">
    <template v-if="urls">
      <div
        class="still-layer"
        :style="{ '--p': TILE_BASE + 'px', '--k': DRIFT_BASE, backgroundImage: `url(${urls.base})` }"
      />
      <div
        class="still-layer"
        :style="{ '--p': TILE_NEAR + 'px', '--k': DRIFT_NEAR, backgroundImage: `url(${urls.near})` }"
      />
    </template>
  </div>
</template>

<style>
.still-backdrop {
  position: fixed;
  inset: 0;
  z-index: -10;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.2s ease-out;
}
.still-backdrop.is-on {
  opacity: 1;
}
/* A layer reaches one tile above the screen. Its offset is the scroll times its fraction, taken modulo the
   tile height, so the wrap is a whole tile and never shows. Transform only: nothing repaints on scroll. */
.still-layer {
  position: absolute;
  inset: calc(var(--p) * -1) 0 0;
  background-size: var(--p) var(--p);
  background-repeat: repeat;
  transform: translate3d(0, mod(var(--sy, 0) * var(--k) * -1px, var(--p)), 0);
  will-change: transform;
}
:root[data-mode='light'] .still-backdrop {
  display: none; /* dark mode only, as the live backdrop */
}
</style>
