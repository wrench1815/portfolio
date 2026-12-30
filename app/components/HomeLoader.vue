<script setup lang="ts">
import { gsap } from 'gsap'

// Full-screen gate for the home page. The ring fills to 90% on a timer while the page loads (a cheat that
// hides loading hiccups), jumps to 100% once `ready`, and then asks for a tap. The tap is also the user
// gesture iOS needs for gyroscope access: it bubbles to the click listener startHeroTilt() puts on window.
const props = defineProps<{ ready: boolean; entered: boolean }>()
const emit = defineEmits<{ enter: [] }>()

const { $lenis } = useNuxtApp()
const pct = ref(0)
const full = ref(false) // ring reached 100: show the button
const timedOut = ref(false) // something never reported: let the visitor in anyway
const TIMEOUT_S = 10

const state = { v: 0 }
const sync = () => (pct.value = Math.round(state.v))

onMounted(() => {
  if (props.entered) return
  $lenis.stop()
  gsap.to(state, { v: 90, duration: 6, ease: 'power2.out', onUpdate: sync })
  gsap.delayedCall(TIMEOUT_S, () => (timedOut.value = true))
})

watch(
  () => props.ready || timedOut.value,
  (go) => {
    if (!go || props.entered) return
    gsap.killTweensOf(state)
    gsap.to(state, { v: 100, duration: 0.6, ease: 'power2.inOut', onUpdate: sync, onComplete: () => (full.value = true) })
  },
)

function enter() {
  $lenis.start()
  emit('enter')
}

onBeforeUnmount(() => {
  gsap.killTweensOf(state)
  $lenis?.start()
})
</script>

<template>
  <Transition leave-active-class="transition-opacity duration-700" leave-to-class="opacity-0">
    <!-- Dark in both themes, like the hero: .space + data-mode="dark" re-declares the dark tokens. -->
    <div
      v-if="!entered"
      class="space fixed inset-0 z-[100] grid place-items-center text-foreground"
      data-mode="dark"
    >
      <!-- The circle is the whole tap target (the click also bubbles to window for the iOS tilt prompt). -->
      <div
        class="relative grid size-[min(64vw,15rem)] place-items-center rounded-full"
        :class="{ 'cursor-pointer': full }"
        @click="full && enter()"
      >
        <svg viewBox="0 0 100 100" class="absolute inset-0 size-full -rotate-90 overflow-visible" fill="none">
          <defs>
            <linearGradient id="loader-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style="stop-color: var(--sp-accent)" />
              <stop offset="1" style="stop-color: var(--sp-main)" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="46" stroke="currentColor" stroke-opacity="0.12" stroke-width="1" />
          <circle
            cx="50"
            cy="50"
            r="46"
            pathLength="100"
            stroke="url(#loader-ring)"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-dasharray="100"
            :stroke-dashoffset="100 - pct"
            class="drop-shadow-[0_0_6px_var(--sp-accent)]"
          />
        </svg>
        <button
          v-if="full"
          type="button"
          class="animate-pulse font-display text-base font-semibold tracking-wide"
        >
          <!-- No handler here: the click bubbles to the circle. -->
          <span class="[@media(pointer:coarse)]:hidden">Click to enter</span>
          <span class="hidden [@media(pointer:coarse)]:inline">Tap to enter</span>
        </button>
        <span v-else class="font-display text-3xl font-bold tabular-nums">{{ pct }}%</span>
      </div>
    </div>
  </Transition>
</template>
