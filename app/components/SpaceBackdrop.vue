<script setup lang="ts">
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// The page behind the sections below the hero (shader mode, dark mode): the hero's own sky, drawn live
// with the hero's camera sway and star twinkle, so it reads as the same space. It draws on a ticker
// callback only while it is on screen (from About entering the viewport on), at 30 fps and a reduced
// resolution; the WebGL context lives as long as the backdrop does. The sky also tilts a little with the
// scroll for depth.
const FPS = 30
const DPR = 1
const OCT = 3
const SCROLL_TILT = 0.12 // fraction of the scroll the sky follows

const el = ref<HTMLCanvasElement>()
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
  const renderer = new Renderer({ canvas, webgl: 2, alpha: false, antialias: false, depth: false, dpr: DPR })
  if (!renderer.isWebgl2) return
  const gl = renderer.gl
  const u = {
    uRes: { value: [1, 1] },
    uScale: { value: 1 },
    uTime: { value: 0 },
    uOct: { value: OCT },
    uCam: { value: [0, 0.16] },
  }
  const mesh = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, { vertex: quadVertex, fragment: skyLiveFragment, uniforms: u, depthTest: false, depthWrite: false }),
    frustumCulled: false,
  })
  const fit = () => {
    renderer.dpr = Math.min(window.devicePixelRatio || 1, DPR)
    renderer.setSize(innerWidth, innerHeight)
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    u.uScale.value = gl.drawingBufferHeight * 0.98
  }
  fit()
  let last = -1
  const tick = (time: number) => {
    if (time - last < 1 / FPS - 0.002) return
    last = time
    if (document.documentElement.dataset.mode === 'light') return
    u.uTime.value = time
    u.uCam.value = [0.15 * Math.sin(time * 0.07), 0.16 + 0.025 * Math.sin(time * 0.11) + (scrollY * SCROLL_TILT) / innerHeight]
    renderer.render({ scene: mesh })
  }
  st = ScrollTrigger.create({
    trigger: '#about',
    start: 'top bottom',
    end: () => ScrollTrigger.maxScroll(window) + 1000, // past the page end: the footer height can change
    invalidateOnRefresh: true,
    onToggle: (self) => {
      on.value = self.isActive
      if (self.isActive) {
        last = -1
        gsap.ticker.add(tick)
      } else gsap.ticker.remove(tick)
    },
  })
  window.addEventListener('resize', fit)
  stop = () => {
    window.removeEventListener('resize', fit)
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
