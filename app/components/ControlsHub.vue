<script setup lang="ts">
import { RiCloseLine, RiMore2Line } from '@remixicon/vue'
import { useEventListener } from '@vueuse/core'

// The one always-visible corner button. It opens a column below it holding the theme toggle and (on the
// home page) the hero settings button, and collapses it again. Those two read the same state and carry
// `data-hub`, so a press on either counts as inside; any other press, or Escape, collapses the column.
const open = useControlsHub()
useEventListener('pointerdown', (e: PointerEvent) => {
  if (open.value && !(e.target as Element).closest('[data-hub]')) open.value = false
})
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape') open.value = false
})
</script>

<template>
  <button
    type="button"
    data-hub
    :aria-label="open ? 'Hide controls' : 'Show controls'"
    :aria-expanded="open"
    class="fixed right-4 top-4 z-50 grid size-11 place-items-center rounded-full border backdrop-blur-md transition-colors"
    :class="open ? 'border-accent bg-accent text-accent-foreground' : 'border-border bg-background/60 text-accent hover:text-[var(--sp-accent-hover)]'"
    @click="open = !open"
  >
    <RiMore2Line class="col-start-1 row-start-1 size-5 transition duration-300" :class="open ? 'rotate-90 scale-50 opacity-0' : ''" />
    <RiCloseLine class="col-start-1 row-start-1 size-5 transition duration-300" :class="open ? '' : '-rotate-90 scale-50 opacity-0'" />
  </button>
</template>
