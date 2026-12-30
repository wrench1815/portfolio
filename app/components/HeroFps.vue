<script setup lang="ts">
// Debug readout (Settings > Debug > Show FPS): frames per second, average and worst frame time over
// each half second, plus which hero mode is on screen. Runs its own requestAnimationFrame loop.
const props = defineProps<{ mode: string }>()
const stats = ref('measuring...')
const screen = ref('')
const spin = ref(0)
let raf = 0

onMounted(() => {
  screen.value = `${Math.round(innerWidth * devicePixelRatio)}px @${devicePixelRatio}x`
  let last = performance.now()
  let start = last
  let frames = 0
  let worst = 0
  const loop = (now: number) => {
    frames++
    worst = Math.max(worst, now - last)
    last = now
    if (now - start >= 500) {
      const fps = (frames * 1000) / (now - start)
      stats.value = `${fps.toFixed(0)} fps  ${(1000 / fps).toFixed(1)} ms  worst ${worst.toFixed(0)} ms`
      // Poster rings that are really running (0 means the poster is hidden or the browser is not animating them).
      spin.value = document.getAnimations().filter((a) => a.playState === 'running' && (a as CSSAnimation).animationName === 'poster-spin').length
      frames = 0
      worst = 0
      start = now
    }
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div
    class="pointer-events-none fixed bottom-20 left-2 z-[60] rounded-lg bg-black/70 px-2 py-1 font-mono text-[11px] leading-tight text-white"
  >
    <div>{{ stats }}</div>
    <div class="text-white/70">{{ props.mode }} · {{ heroTilt.on ? 'tilt on' : 'tilt off' }} · {{ screen }} · spin {{ spin }}</div>
  </div>
</template>
