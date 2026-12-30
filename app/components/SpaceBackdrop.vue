<script setup lang="ts">
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Fixed starfield and nebula behind the sections below the hero (shader mode only, dark mode only).
// The star layers are the poster's (space-theme.css) and tile, so they wrap on a modulo and drift at
// different rates for depth. The nebula is one tall static layer that drifts slowly. Everything is
// transform-only and is driven by a plain ScrollTrigger on Lenis' scroll events: no ticker callback.
const far = ref<HTMLElement>()
const near = ref<HTMLElement>()
const neb = ref<HTMLElement>()
let st: ScrollTrigger | undefined

onMounted(() => {
  const set = (el: HTMLElement | undefined, y: number) => el && (el.style.transform = `translate3d(0,${-y}px,0)`)
  st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: () => {
      const y = scrollY
      set(far.value, (y * 0.06) % 300)
      set(near.value, (y * 0.16) % 380)
      set(neb.value, Math.min(y * 0.1, 700))
    },
  })
})
onBeforeUnmount(() => st?.kill())
</script>

<template>
  <div class="space-backdrop" aria-hidden="true">
    <div ref="neb" class="space-neb" />
    <div ref="far" class="poster-stars poster-stars-far" />
    <div ref="near" class="poster-stars poster-stars-near" />
  </div>
</template>

<style>
.space-backdrop {
  --px: 0;
  --py: 0;
  position: fixed;
  inset: 0;
  z-index: -10;
  overflow: hidden;
  pointer-events: none;
  animation: backdrop-in 1.4s ease-out both;
}
:root[data-mode='light'] .space-backdrop {
  display: none; /* dark mode only for now */
}
/* Tall enough to wrap the tile height plus the drift. */
.space-backdrop .poster-stars {
  inset: -420px -30px;
}
.space-neb {
  position: absolute;
  inset: 0 0 -700px;
  will-change: transform;
  background:
    radial-gradient(ellipse 55% 14% at 18% 14%, rgb(0 194 168 / 0.14), transparent 70%),
    radial-gradient(ellipse 42% 12% at 86% 34%, rgb(242 0 204 / 0.09), transparent 70%),
    radial-gradient(ellipse 50% 13% at 28% 62%, rgb(242 139 0 / 0.06), transparent 70%),
    radial-gradient(ellipse 60% 15% at 76% 88%, rgb(0 194 168 / 0.12), transparent 70%);
}
@keyframes backdrop-in {
  from {
    opacity: 0;
  }
}
</style>
