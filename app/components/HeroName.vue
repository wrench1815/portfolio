<script setup lang="ts">
import { gsap } from 'gsap'

// Letters lean toward the cursor (landing-page.md section 7). Mouse only; touch has no cursor.
const words = ['Hardeep', 'Kumar']
const root = ref<HTMLElement>()

let cleanup = () => {}

onMounted(() => {
  const el = root.value
  if (!el) return
  const letters = [...el.querySelectorAll<HTMLElement>('[data-letter]')]
  const moves = letters.map((l) => ({
    el: l,
    x: gsap.quickTo(l, 'x', { duration: 0.6, ease: 'power3.out' }),
    y: gsap.quickTo(l, 'y', { duration: 0.6, ease: 'power3.out' }),
  }))

  const REACH = 220 // px
  const PULL = 9 // px at the cursor
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    for (const m of moves) {
      const r = m.el.getBoundingClientRect()
      // Measure from the letter's resting centre: remove the current offset.
      const cx = r.left + r.width / 2 - (gsap.getProperty(m.el, 'x') as number)
      const cy = r.top + r.height / 2 - (gsap.getProperty(m.el, 'y') as number)
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      const d = Math.hypot(dx, dy) || 1
      const k = Math.exp(-((d / REACH) ** 2)) * PULL
      m.x((dx / d) * k)
      m.y((dy / d) * k)
    }
  }
  const onLeave = () => moves.forEach((m) => (m.x(0), m.y(0)))

  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  cleanup = () => {
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    gsap.killTweensOf(letters)
  }
})

onBeforeUnmount(() => cleanup())
</script>

<template>
  <h1 ref="root" aria-label="Hardeep Kumar">
    <template v-for="(word, i) in words" :key="word">
      <br v-if="i" />
      <span aria-hidden="true">
        <span v-for="(ch, j) in word" :key="j" data-letter class="inline-block will-change-transform">
          <!-- Inner wrapper carries the pull transform, so it never fights the cursor lean. -->
          <span data-pull class="inline-block">{{ ch }}</span>
        </span>
      </span>
    </template>
  </h1>
</template>
