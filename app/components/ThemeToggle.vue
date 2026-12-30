<script setup lang="ts">
import { RiMoonLine, RiSunLine } from '@remixicon/vue'

const btn = ref<HTMLElement>()

function onClick() {
  const r = btn.value!.getBoundingClientRect()
  toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
}
</script>

<template>
  <!-- Corner button, same look as the hero settings button. Dark is the default (no data-mode yet),
       so the sun (switch to light) shows unless <html data-mode="light">. -->
  <button
    ref="btn"
    type="button"
    aria-label="Toggle light and dark mode"
    class="theme-toggle fixed right-4 top-4 z-50 grid size-11 place-items-center rounded-full border border-border bg-background/60 text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground"
    @click="onClick"
  >
    <RiSunLine class="theme-icon theme-sun" />
    <RiMoonLine class="theme-icon theme-moon" />
  </button>
</template>

<style>
.theme-toggle .theme-icon {
  grid-area: 1 / 1;
  width: 1.25rem;
  height: 1.25rem;
  transition: transform 0.5s ease, opacity 0.5s ease;
}
.theme-toggle .theme-moon {
  opacity: 0;
  transform: rotate(-90deg) scale(0.5);
}
:root[data-mode='light'] .theme-toggle .theme-sun {
  opacity: 0;
  transform: rotate(90deg) scale(0.5);
}
:root[data-mode='light'] .theme-toggle .theme-moon {
  opacity: 1;
  transform: none;
}
</style>
