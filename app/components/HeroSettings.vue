<script setup lang="ts">
import { RiCheckLine, RiEqualizerLine } from '@remixicon/vue'
import { onClickOutside, useEventListener } from '@vueuse/core'

// Floating settings button, top right. Today: hero quality. Room for more (hide text, ...).
const { quality, setQuality } = useHeroSettings()

const open = ref(false)
const root = ref<HTMLElement>()
onClickOutside(root, () => (open.value = false))
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape') open.value = false
})
</script>

<template>
  <div ref="root" class="fixed right-4 top-4 z-50">
    <button
      type="button"
      aria-label="Settings"
      :aria-expanded="open"
      class="grid size-11 place-items-center rounded-full border border-border bg-background/60 text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground"
      :class="open ? 'text-foreground' : ''"
      @click="open = !open"
    >
      <RiEqualizerLine class="size-5 transition-transform duration-300" :class="open ? 'rotate-90' : ''" />
    </button>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-1 scale-95 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-1 scale-95 opacity-0"
    >
      <div
        v-if="open"
        role="dialog"
        aria-label="Settings"
        class="absolute right-0 top-14 w-64 origin-top-right rounded-2xl border border-border bg-background/80 p-2 backdrop-blur-md"
      >
        <p class="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Black hole quality</p>
        <ul role="radiogroup" aria-label="Black hole quality">
          <li v-for="q in HERO_QUALITIES" :key="q.id">
            <button
              type="button"
              role="radio"
              :aria-checked="quality === q.id"
              class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
              :class="quality === q.id ? 'bg-card' : ''"
              @click="setQuality(q.id)"
            >
              <span>
                <span class="block text-sm font-semibold">{{ q.label }}</span>
                <span class="block text-xs text-muted-foreground">{{ q.hint }}</span>
              </span>
              <RiCheckLine v-if="quality === q.id" class="size-4 shrink-0 text-[var(--sp-main)]" />
            </button>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>
