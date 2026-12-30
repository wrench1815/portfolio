<script setup lang="ts">
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// The page behind the sections below the hero (shader mode, dark mode): the hero's own sky (same star
// and nebula functions, `skyBakeFragment`) rendered ONCE into a wide panorama on a 2D canvas, then moved
// with the compositor only: a slow left-right drift (CSS animation, like the hero's yaw sway) and a
// vertical parallax from the scroll. The WebGL context that bakes it is released straight away, so
// nothing runs per frame and the sky is exactly the hero's, plus a stronger nebula.
const PAN = 1.7 // panorama width in screens
const DROP = 520 // extra height for the scroll parallax, px
const FACTOR = 0.12 // how much of the scroll the sky follows

const outer = ref<HTMLElement>()
const sky = ref<HTMLCanvasElement>()
const ready = ref(false)
let st: ScrollTrigger | undefined
let dead = false

onMounted(async () => {
  const dst = sky.value
  if (!dst) return
  const w = Math.round(innerWidth * PAN)
  const h = innerHeight + DROP
  const [{ Renderer, Program, Mesh, Triangle }, { quadVertex, skyBakeFragment }] = await Promise.all([
    import('ogl'),
    import('~/shaders/horizon'),
  ])
  if (dead) return
  const src = document.createElement('canvas')
  const renderer = new Renderer({ canvas: src, webgl: 2, alpha: false, antialias: false, depth: false, dpr: 1 })
  if (!renderer.isWebgl2) return
  const gl = renderer.gl
  renderer.setSize(w, h)
  const program = new Program(gl, {
    vertex: quadVertex,
    fragment: skyBakeFragment,
    uniforms: { uRes: { value: [w, h] }, uUnit: { value: innerHeight * 0.98 }, uTime: { value: 40 }, uOct: { value: 4 }, uCam: { value: [0, 0] } },
    depthTest: false,
    depthWrite: false,
  })
  renderer.render({ scene: new Mesh(gl, { geometry: new Triangle(gl), program, frustumCulled: false }) })
  dst.width = w
  dst.height = h
  dst.getContext('2d')!.drawImage(src, 0, 0)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  ready.value = true

  st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: () => {
      if (outer.value) outer.value.style.transform = `translate3d(0,${-Math.min(scrollY * FACTOR, DROP)}px,0)`
    },
  })
})
onBeforeUnmount(() => {
  dead = true
  st?.kill()
})
</script>

<template>
  <div class="space-backdrop" :class="{ 'is-ready': ready }" aria-hidden="true">
    <div ref="outer" class="space-backdrop-y">
      <canvas ref="sky" class="space-backdrop-sky" :style="{ width: `${PAN * 100}vw` }" />
    </div>
  </div>
</template>

<style>
.space-backdrop {
  position: fixed;
  inset: 0;
  z-index: -10;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.4s ease-out;
}
.space-backdrop.is-ready {
  opacity: 1;
}
:root[data-mode='light'] .space-backdrop {
  display: none; /* dark mode only for now */
}
.space-backdrop-y {
  will-change: transform;
}
.space-backdrop-sky {
  display: block;
  height: calc(100vh + 520px);
  will-change: transform;
  animation: backdrop-pan 80s ease-in-out infinite alternate;
}
/* Left to right and back, the width the panorama has beyond one screen. */
@keyframes backdrop-pan {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(calc(-100vw * 0.7), 0, 0);
  }
}
</style>
