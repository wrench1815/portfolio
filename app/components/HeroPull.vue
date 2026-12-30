<script setup lang="ts">
import { gsap } from 'gsap'

// The hole pulls the hero text in. Every [data-pull] element spirals toward the hole, stretches
// along its path, and shrinks as it goes, like something receding in depth toward the hole. Nothing
// is hidden: the text stays in front. Runs on GSAP's ticker.
// Geometry is measured once (document coordinates), so per-frame work is style writes only.
const props = defineProps<{ enabled: boolean }>()

const progress = { v: 0 } // 0..1, eased on toggle
let els: HTMLElement[] = []
let rest: { cx: number; cy: number; w: number; h: number }[] = []
let hole = { x: 0, y: 0 }
let rmax = 1
let gain = 1 // phones: the hole is far above the text, so pull harder for the closest text to reach it
let running = false

function clear() {
  for (const e of els) {
    e.style.transform = ''
    e.style.transformOrigin = ''
    e.style.opacity = ''
  }
}

function measure() {
  const host = document.querySelector<HTMLElement>('[data-hero-canvas]')
  if (!host) return
  els = [...document.querySelectorAll<HTMLElement>('#horizon [data-pull]')]
  clear()
  const sx = window.scrollX
  const sy = window.scrollY
  const hr = host.getBoundingClientRect()
  const cs = getComputedStyle(host)
  const hx = (parseFloat(cs.getPropertyValue('--hole-x')) || 72) / 100
  const hy = (parseFloat(cs.getPropertyValue('--hole-y')) || 42) / 100
  hole = { x: hr.left + sx + hx * hr.width, y: hr.top + sy + hy * hr.height }
  rmax = 0.62 * Math.max(hr.width, hr.height)
  gain = hr.width < 768 ? 2 : 1
  rest = els.map((e) => {
    const r = e.getBoundingClientRect()
    return { cx: r.left + sx + r.width / 2, cy: r.top + sy + r.height / 2, w: r.width, h: r.height }
  })
}

function apply(time: number) {
  const p = progress.v
  els.forEach((e, i) => {
    const r = rest[i]!
    const dx = hole.x - r.cx
    const dy = hole.y - r.cy
    const d = Math.hypot(dx, dy) || 1
    // Closer to the hole = stronger; the ripple runs inward along the distance.
    const s = Math.min(1, Math.pow(Math.max(0, 1 - d / rmax), 1.5) * gain * (0.72 + 0.28 * Math.sin(time * 1.3 - d * 0.01))) * p
    // Spiral: the offset from the hole rotates (clockwise on screen) and shrinks toward it. The stretch
    // axis is the inward direction tilted onto that path.
    const th = s * 0.55
    const cos = Math.cos(th)
    const sin = Math.sin(th)
    const k = 1 - s * 0.8
    const rx = -dx
    const ry = -dy
    const shiftX = (rx * cos - ry * sin) * k - rx
    const shiftY = (rx * sin + ry * cos) * k - ry
    const axis = Math.atan2(dy, dx) - th * 0.8
    const deg = (axis * 180) / Math.PI
    const depth = 1 - s * 0.7 // perspective: smaller as it recedes, in step with converging on the hole
    // Anchor the far side so the stretch grows along the path toward the hole.
    e.style.transformOrigin = `${(r.w / 2) * (1 - Math.cos(axis))}px ${(r.h / 2) * (1 - Math.sin(axis))}px`
    e.style.transform = `translate(${shiftX}px, ${shiftY}px) rotate(${deg}deg) scale(${(1 + s * 1.2) * depth}, ${depth / (1 + s * 0.3)}) rotate(${-deg}deg)`
    e.style.opacity = String(1 - 0.4 * s)
  })
}

const tick = (time: number) => {
  apply(time)
  if (progress.v === 0 && !props.enabled) stop()
}

function start() {
  if (running) return
  running = true
  gsap.ticker.add(tick)
}
function stop() {
  if (!running) return
  running = false
  gsap.ticker.remove(tick)
  clear()
}

let ro: ResizeObserver | undefined

watch(
  () => props.enabled,
  (on) => {
    if (on) {
      measure()
      start()
    }
    gsap.to(progress, { v: on ? 1 : 0, duration: on ? 2 : 1, ease: 'power2.inOut', overwrite: true })
  },
)

onMounted(() => {
  const section = document.getElementById('horizon')
  if (section) {
    ro = new ResizeObserver(() => {
      if (running) measure()
    })
    ro.observe(section)
  }
  if (props.enabled) {
    measure()
    start()
    gsap.to(progress, { v: 1, duration: 2, ease: 'power2.inOut' })
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
  gsap.killTweensOf(progress)
  stop()
})
</script>

<template>
  <span class="hidden" />
</template>
