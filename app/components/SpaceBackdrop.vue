<script setup lang="ts">
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// The page behind the sections below the hero (shader mode, dark mode): the hero's own sky, drawn live
// with the hero's camera sway and star twinkle, so it reads as the same space. It draws on a ticker
// callback only while it is on screen (from About entering the viewport on), at 30 fps and a reduced
// resolution; the WebGL context lives as long as the backdrop does. The sky leans toward the cursor like
// the hero's, bends the stars around the cursor like a small black hole, and tilts a little with the
// scroll, the three star layers each by their own amount (parallax).
const FPS = 30
const DPR = 1
const OCT = 3
const SCROLL_TILT = 0.06 // fraction of the scroll the nebula and the whole sky follow; the star layers add their own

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
  const renderer = new Renderer({ canvas, webgl: 2, alpha: false, antialias: false, depth: false, dpr: DPR })
  if (!renderer.isWebgl2) return
  const gl = renderer.gl
  const u = {
    uRes: { value: [1, 1] },
    uScale: { value: 1 },
    uTime: { value: 0 },
    uOct: { value: OCT },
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
  const fit = () => {
    renderer.dpr = Math.min(window.devicePixelRatio || 1, DPR)
    renderer.setSize(innerWidth, innerHeight)
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    u.uScale.value = gl.drawingBufferHeight * 0.98
  }
  fit()
  const onPointer = (e: PointerEvent) => {
    ptr.on = e.pointerType !== 'touch'
    ptr.x = e.clientX
    ptr.y = e.clientY
    target.x = (e.clientX / innerWidth - 0.5) * 2
    target.y = (e.clientY / innerHeight - 0.5) * 2
  }
  let last = -1
  const tick = (time: number) => {
    const dt = time - last
    if (dt < 1 / FPS - 0.002) return
    last = time
    if (document.documentElement.dataset.mode === 'light') return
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
    u.uLens.value = ptr.k
    u.uPar.value = scrollY / innerHeight
    u.uTime.value = time
    u.uCam.value = [
      cur.x * 0.5 + 0.15 * Math.sin(time * 0.07),
      0.16 - cur.y * 0.1 + 0.025 * Math.sin(time * 0.11) + (scrollY * SCROLL_TILT) / innerHeight,
    ]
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
  const onLeave = () => (ptr.on = false)
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  stop = () => {
    window.removeEventListener('resize', fit)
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
