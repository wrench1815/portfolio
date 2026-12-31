<script setup lang="ts">
import { RiArrowUpLine } from '@remixicon/vue'

// The way out: the page falls in at the top, so the footer climbs back, with the same long eased Lenis jump
// as the hero's "Fall in" button.
const { $lenis } = useNuxtApp()
const climb = () => $lenis.scrollTo(0, { duration: 3.2, easing: (t: number) => 1 - Math.pow(1 - t, 3) })

// Spaghettification (tailwind.css, .spaghetti-link): each letter gets --k, 0 at the first letter to 1 at the last,
// so the ones nearest the arrow (the "hole") stretch the most as you reach the bottom.
const text = 'Back to the horizon'
const total = text.replace(/ /g, '').length - 1
let n = 0
const words = text.split(' ').map((w) => [...w].map((c) => ({ c, k: +(n++ / total).toFixed(3) })))
</script>

<template>
  <div class="min-h-screen overflow-x-clip">
    <SiteNav />
    <slot />
    <footer data-mode="dark" class="space halo relative !bg-transparent px-[6vw] pb-28 pt-16 text-sm text-muted-foreground md:pb-8">
      <!-- The footer's top edge is the event horizon: a lit line (teal at the ends, hot orange in the middle) with a
           glow, a faint bloom of light above it, and a white-hot spark that runs along it. It brightens as you fall
           toward it (--fall from DepthRail, 0..1). -->
      <div class="pointer-events-none absolute inset-x-0 top-0" style="opacity: calc(0.45 + var(--fall, 0) * 0.55)" aria-hidden="true">
        <span class="absolute inset-x-[8%] -top-20 h-20 bg-[radial-gradient(ellipse_at_bottom,color-mix(in_srgb,var(--sp-main)_22%,transparent),transparent_70%)]" />
        <span class="absolute inset-x-0 -top-px h-1.5 bg-[linear-gradient(90deg,transparent,var(--sp-main)_22%,var(--sp-accent)_50%,var(--sp-main)_78%,transparent)] opacity-60 blur-md" />
        <span class="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--sp-main)_22%,var(--sp-accent)_50%,var(--sp-main)_78%,transparent)]" />
        <span class="absolute inset-x-0 top-0 h-px overflow-hidden">
          <span class="absolute top-0 h-px w-40 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--sp-accent)_45%,white),transparent)] [animation:waypoint-run_9s_linear_infinite]" />
        </span>
      </div>
      <!-- Huge and faint, orange on hover: the orange is the footer's one link. text-shadow is cleared so the .halo glow does not smear the big letters. The padding below
           leaves room for the letters to stretch. -->
      <a
        href="#horizon"
        aria-label="Back to the horizon"
        @click.prevent.stop="climb"
        class="spaghetti-link group mx-auto flex max-w-5xl items-end justify-between gap-6 pb-[0.9em] font-display text-[clamp(1.75rem,6.5vw,6rem)] font-extrabold leading-[1] tracking-tight text-[color-mix(in_srgb,var(--sp-main)_22%,transparent)] transition-colors duration-500 [text-shadow:none] hover:text-[var(--sp-accent)]"
      >
        <span aria-hidden="true">
          <template v-for="(w, wi) in words" :key="wi">
            <span class="inline-block whitespace-nowrap">
              <span v-for="(l, li) in w" :key="li" class="spaghetti-letter" :style="{ '--k': l.k }">{{ l.c }}</span>
            </span>
            {{ wi < words.length - 1 ? ' ' : '' }}
          </template>
        </span>
        <RiArrowUpLine class="mb-[0.15em] size-[0.8em] shrink-0 transition-transform duration-500 group-hover:-translate-y-2" />
      </a>
      <p class="mx-auto mt-8 max-w-5xl">© {{ new Date().getFullYear() }} Hardeep Kumar</p>
    </footer>
  </div>
</template>
