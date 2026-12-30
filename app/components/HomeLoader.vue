<script setup lang="ts">
import { gsap } from 'gsap'

// Full-screen gate for the home page, over a warp-tunnel starfield. A huge percentage fills with colour from the
// bottom as the page loads, with a hairline progress bar (a comet at its head) and a status line under it.
// The number fills to 90% on a timer (a cheat that hides loading hiccups), jumps to 100% once `ready`, and
// then asks for a tap anywhere. The tap is also the user gesture iOS needs for gyroscope access: it bubbles
// to the click listener startHeroTilt() puts on window.
const props = defineProps<{ ready: boolean; entered: boolean }>()
const emit = defineEmits<{ enter: [] }>()

const { $lenis } = useNuxtApp()
const pct = ref(0)
const full = ref(false) // reached 100: ask for the tap
const timedOut = ref(false) // something never reported: let the visitor in anyway
const TIMEOUT_S = 10

// Status line: the last line whose threshold has been passed. Flavour text keyed to the timer, so it says
// nothing technical.
const STATUS = [
  { at: 0, text: 'Charting the void' },
  { at: 20, text: 'Warming the engines' },
  { at: 45, text: 'Bending the light' },
  { at: 70, text: 'Approaching the horizon' },
  { at: 90, text: 'Almost at the edge' },
]
const status = computed(() => (full.value ? 'The horizon awaits' : STATUS.findLast((s) => pct.value >= s.at)!.text))

const state = { v: 0 }
const sync = () => (pct.value = Math.round(state.v))

const stars = ref<HTMLElement>()
const content = ref<HTMLElement>()
const warpCanvas = ref<HTMLCanvasElement>()

// Warp tunnel: stars streak out of the centre, faster as the progress climbs (mode 'load', which keeps the
// full-speed streaks at 100%), and rush past faster still when the visitor enters ('jump'). A plain 2D
// canvas on GSAP's ticker: no shader to compile while the page is still loading.
const warp = { speed: 0.05, alpha: 0.35 }
let mode: 'load' | 'jump' = 'load'
let stopWarp = () => {}

function startWarp() {
  const cv = warpCanvas.value!
  const ctx = cv.getContext('2d')!
  let W = 0
  let H = 0
  let R = 0 // centre to corner, px
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5)
    W = innerWidth
    H = innerHeight
    cv.width = W * d
    cv.height = H * d
    ctx.setTransform(d, 0, 0, d, 0, 0)
    R = Math.hypot(W, H) / 2
  }
  fit()
  addEventListener('resize', fit)

  const COLORS = ['255,255,255', '190,255,245', '255,214,160', '255,190,240']
  const mk = (r: number) => ({ a: Math.random() * Math.PI * 2, r, c: COLORS[(Math.random() * COLORS.length) | 0]!, w: 0.8 + Math.random() })
  const field = Array.from({ length: W < 768 ? 100 : 180 }, () => mk(0.03 + Math.random() * 0.97))

  const draw = (_t: number, dtMs: number) => {
    if (document.hidden) return
    if (mode === 'load') {
      const p = pct.value / 100
      warp.speed += (0.05 + p * p * 0.9 - warp.speed) * 0.1
      warp.alpha = 0.35 + p * 0.55
    }
    // Cap at two frames: the hero compiling its shader stalls the main thread, and one long frame would
    // otherwise throw every star far down its path at once (the flick).
    const dt = Math.min(dtMs, 34) / 1000
    ctx.clearRect(0, 0, W, H)
    ctx.lineCap = 'round'
    for (const s of field) {
      const v = (s.r + 0.05) * warp.speed * 2 // radial speed per second
      s.r += v * dt
      // Reset only once the star is well past the screen corner, so it never pops out inside the view.
      if (s.r > 1.15) {
        Object.assign(s, mk(0.02 + Math.random() * 0.04))
        continue
      }
      // Streak length follows the speed, not the frame time, so a slow frame does not change it. At least
      // 1.5px long: a zero-length line draws nothing, and slow stars should still be dots.
      const tail = Math.max(Math.min(s.r - v * 0.1, s.r - 1.5 / R), 0)
      const cos = Math.cos(s.a)
      const sin = Math.sin(s.a)
      // Fade in over the first stretch (new stars grow out of the centre) and out near the far end.
      const fade = Math.min(1, s.r * 3) * Math.min(1, (1.15 - s.r) * 6)
      ctx.strokeStyle = `rgba(${s.c},${warp.alpha * fade})`
      ctx.lineWidth = s.w * (0.6 + s.r)
      ctx.beginPath()
      ctx.moveTo(W / 2 + cos * tail * R, H / 2 + sin * tail * R)
      ctx.lineTo(W / 2 + cos * s.r * R, H / 2 + sin * s.r * R)
      ctx.stroke()
    }
  }
  gsap.ticker.add(draw)
  stopWarp = () => {
    gsap.ticker.remove(draw)
    removeEventListener('resize', fit)
  }
}

onMounted(() => {
  if (props.entered) return
  $lenis.stop()
  startWarp()
  gsap.to(state, { v: 90, duration: 6, ease: 'power2.out', onUpdate: sync })
  gsap.delayedCall(TIMEOUT_S, () => (timedOut.value = true))})


watch(
  () => props.ready || timedOut.value,
  (go) => {
    if (!go || props.entered) return
    gsap.killTweensOf(state)
    gsap.to(state, { v: 100, duration: 0.6, ease: 'power2.inOut', onUpdate: sync, onComplete: () => (full.value = true) })
  },
)

// The content rushes at the viewer while the overlay fades out (the Transition below, 700 ms) and the
// hero's intro starts.
function enter() {
  if (!full.value || props.entered) return
  $lenis.start()
  mode = 'jump'
  gsap.to(warp, { speed: 3.5, alpha: 1, duration: 0.5, ease: 'power2.in' })
  gsap.to(content.value!, { scale: 1.6, opacity: 0, filter: 'blur(10px)', duration: 0.7, ease: 'power3.in' })
  gsap.to(stars.value!, { scale: 1.4, duration: 0.7, ease: 'power2.in' })
  emit('enter')
}

onBeforeUnmount(() => {
  stopWarp()
  gsap.killTweensOf([state, warp])
  $lenis?.start()
})
</script>

<template>
  <!-- The component itself stays mounted on the page after entering, so the starfield stops here. -->
  <Transition leave-active-class="transition-opacity duration-700" leave-to-class="opacity-0" @after-leave="() => stopWarp()">
    <!-- Dark in both themes, like the hero: .space + data-mode="dark" re-declares the dark tokens. -->
    <!-- The whole screen is the tap target (the click also bubbles to window for the iOS tilt prompt). -->
    <div
      v-if="!entered"
      class="space fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden text-foreground"
      :class="{ 'cursor-pointer': full }"
      data-mode="dark"
      :style="{ '--p': pct / 100 }"
      @click="enter"
    >
      <!-- Drifting stars (the hero poster's layers) and a haze that warms up with the progress. -->
      <div ref="stars" class="pointer-events-none absolute inset-0" aria-hidden="true">
        <div class="poster-stars poster-stars-far loader-drift-far" />
        <div class="poster-stars poster-stars-near loader-drift-near" />
        <div class="loader-haze absolute inset-0" />
      </div>

      <canvas ref="warpCanvas" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />

      <div ref="content" class="relative flex flex-col items-center gap-8">
        <!-- The number is outlined by a dim fill; the bright gradient rises through it with the progress. -->
        <span class="loader-num relative font-display text-[clamp(6rem,26vw,13rem)] font-extrabold leading-none tabular-nums">
          {{ pct }}<span class="absolute left-full top-[0.12em] text-[0.3em] font-bold text-accent">%</span>
        </span>

        <!-- Fixed height: the hairline bar while loading, the prompt once full. -->
        <div class="grid h-7 w-[min(64vw,22rem)] place-items-center">
          <div
            class="relative col-start-1 row-start-1 h-px w-full bg-foreground/15 transition-opacity duration-300"
            :class="full ? 'opacity-0' : 'opacity-100'"
          >
            <div class="relative h-full origin-left bg-gradient-to-r from-accent to-[var(--sp-main)]" :style="{ transform: `scaleX(${pct / 100})` }" />
            <span
              class="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_#fff,0_0_16px_var(--sp-accent)]"
              :style="{ left: `${pct}%` }"
            />
          </div>
          <span
            class="col-start-1 row-start-1 font-display text-xl font-semibold tracking-wide transition-opacity duration-300"
            :class="full ? 'animate-pulse opacity-100' : 'opacity-0'"
          >
            <span class="[@media(pointer:coarse)]:hidden">Click to enter</span>
            <span class="hidden [@media(pointer:coarse)]:inline">Tap to enter</span>
          </span>
        </div>

        <div class="h-6 text-center text-sm uppercase tracking-[0.25em] text-muted-foreground">
          <Transition
            mode="out-in"
            enter-active-class="transition duration-300"
            enter-from-class="translate-y-1 opacity-0"
            leave-active-class="transition duration-200"
            leave-to-class="-translate-y-1 opacity-0"
          >
            <p :key="status">{{ status }}</p>
          </Transition>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.loader-haze {
  background: radial-gradient(
    circle at 50% 46%,
    color-mix(in srgb, var(--sp-main) calc(var(--p) * 26%), transparent),
    transparent 55%
  );
}
.loader-drift-far {
  animation: loader-drift 90s linear infinite alternate;
}
.loader-drift-near {
  animation: loader-drift 55s linear infinite alternate-reverse;
}
@keyframes loader-drift {
  to {
    transform: translate(-40px, 24px);
  }
}

/* Hard colour stop at the progress: bright below it, a faint outline-coloured fill above. */
.loader-num {
  background: linear-gradient(
    to top,
    var(--sp-main),
    var(--sp-accent) calc(var(--p) * 100%),
    color-mix(in srgb, var(--sp-text) 9%, transparent) calc(var(--p) * 100%)
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 calc(var(--p) * 28px) color-mix(in srgb, var(--sp-accent) 45%, transparent));
}
</style>
