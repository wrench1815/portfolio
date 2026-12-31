<script setup lang="ts">
import { RiArrowUpLine } from '@remixicon/vue'

// The way out: the page falls in at the top, so the footer climbs back, with the same long eased Lenis jump
// as the hero's "Fall in" button.
const { $lenis } = useNuxtApp()
const climb = () => $lenis.scrollTo(0, { duration: 3.2, easing: (t: number) => 1 - Math.pow(1 - t, 3) })
</script>

<template>
  <div class="min-h-screen overflow-x-clip">
    <SiteNav />
    <slot />
    <footer data-mode="dark" class="space halo !bg-transparent border-t border-border px-[6vw] pb-28 pt-16 text-sm text-muted-foreground md:pb-8">
      <!-- Huge and faint, orange on hover: the orange is the footer's one link. text-shadow is cleared so the
           .halo glow does not smear the big letters. -->
      <a
        href="#horizon"
        @click.prevent.stop="climb"
        class="group mx-auto flex max-w-5xl items-end justify-between gap-6 font-display text-[clamp(1.75rem,6.5vw,6rem)] font-extrabold leading-[1] tracking-tight text-[color-mix(in_srgb,var(--sp-main)_22%,transparent)] transition-colors duration-500 [text-shadow:none] hover:text-[var(--sp-accent)]"
      >
        Back to the horizon
        <RiArrowUpLine class="mb-[0.15em] size-[0.8em] shrink-0 transition-transform duration-500 group-hover:-translate-y-2" />
      </a>
      <p class="mx-auto mt-8 max-w-5xl">© {{ new Date().getFullYear() }} Hardeep Kumar</p>
    </footer>
  </div>
</template>
