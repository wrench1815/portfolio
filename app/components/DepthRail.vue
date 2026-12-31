<script setup lang="ts">
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Fixed rail at the right edge: a glowing mark sinks as the page scrolls (the thesis: you fall into the page).
// Page scroll progress comes from a ScrollTrigger on Lenis' shared ticker (no second scroll listener); it is
// written as --p (0..1) and the mark and label follow it in CSS.
const rail = ref<HTMLElement>()
let st: ScrollTrigger | undefined
onMounted(() => {
  st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => rail.value?.style.setProperty('--p', self.progress.toFixed(4)),
  })
})
onBeforeUnmount(() => st?.kill())
</script>

<template>
  <!-- Desktop only: phones have the bottom nav bar and no room at the edge. -->
  <div
    ref="rail"
    class="pointer-events-none fixed right-5 top-1/2 z-30 hidden h-[44vh] -translate-y-1/2 flex-col items-center md:flex"
    style="--p: 0"
    aria-hidden="true"
  >
    <span class="relative block w-px flex-1 bg-border">
      <span
        class="absolute left-1/2 top-[calc(var(--p)*100%)] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--sp-accent)] shadow-[0_0_14px_var(--sp-accent)]"
      />
    </span>
    <span
      class="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground [text-orientation:mixed] [writing-mode:vertical-rl]"
      :style="{ opacity: 'clamp(0, calc(var(--p) * 6), 0.8)' }"
    >
      past the horizon
    </span>
  </div>
</template>
