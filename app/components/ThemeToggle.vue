<script setup lang="ts">
import { RiMoonFill, RiSunFill } from '@remixicon/vue'

const btn = ref<HTMLElement>()
const hub = useControlsHub()
const { settings, ready } = useHeroSettings()

// Compile the jump shader while the browser is idle, so the first toggle does not hitch. Only when that
// animation is the saved choice (ready = saved settings read), and again if it is picked later.
onMounted(() => {
  watch(
    [ready, () => settings.value.themeAnim],
    () => {
      if (!ready.value || settings.value.themeAnim !== 'jump') return
      if ('requestIdleCallback' in window) requestIdleCallback(() => warmThemeWipe())
      else setTimeout(warmThemeWipe, 1500)
    },
    { immediate: true },
  )
})

// The chosen animation (settings panel). No origin makes the switch instant.
function onClick() {
  const r = btn.value!.getBoundingClientRect()
  const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  const anim = settings.value.themeAnim
  if (anim === 'ring') toggleThemeClassic(origin)
  else toggleTheme(anim === 'jump' ? origin : undefined)
}
</script>

<template>
  <!-- Corner button, same look as the hero settings button; it sits under the hub button and slides out
       of it when the hub opens. Dark is the default (no data-mode yet), so the sun (switch to light)
       shows unless <html data-mode="light">. -->
  <button
    ref="btn"
    type="button"
    data-hub
    aria-label="Toggle light and dark mode"
    :inert="!hub"
    class="theme-toggle fixed right-4 top-[4.5rem] z-50 grid size-11 place-items-center rounded-full border border-border bg-background/60 text-muted-foreground backdrop-blur-md transition duration-300 ease-out hover:text-foreground"
    :class="hub ? '' : 'pointer-events-none -translate-y-14 scale-50 opacity-0'"
    @click="onClick"
  >
    <RiSunFill class="theme-icon theme-sun" />
    <RiMoonFill class="theme-icon theme-moon" />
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
