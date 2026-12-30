<script setup lang="ts">
import { RiCodeBoxLine, RiLinksLine, RiQuillPenLine, RiTimeLine, RiUserLine } from '@remixicon/vue'

const items = [
  { id: 'about', label: 'About', icon: RiUserLine },
  { id: 'built', label: 'Built', icon: RiCodeBoxLine },
  { id: 'now', label: 'Now', icon: RiTimeLine },
  { id: 'writing', label: 'Writing', icon: RiQuillPenLine },
  { id: 'find-me', label: 'Find me', icon: RiLinksLine },
]

const route = useRoute()
const { $lenis } = useNuxtApp()

// Home: scroll with Lenis. Elsewhere: navigate to the hash and let Nuxt's router scroll to it
// (an instant jump on arrival; a custom page:finish scroll got overridden by the router).
async function goToSection(id: string) {
  if (route.path === '/') return $lenis.scrollTo(`#${id}`)
  await navigateTo({ path: '/', hash: `#${id}` })
}

const activeId = useActiveSection(['horizon', ...items.map((i) => i.id)])
</script>

<template>
  <ControlsHub />
  <ThemeToggle />

  <!-- Desktop: floating pill, top centre -->
  <nav
    class="fixed left-1/2 top-4 z-50 hidden -translate-x-1/2 items-center gap-4 rounded-full border border-border bg-background/60 py-1.5 pl-5 pr-1.5 backdrop-blur-md md:flex"
  >
    <a href="/#horizon" @click.prevent="goToSection('horizon')" class="whitespace-nowrap font-display text-sm font-bold tracking-tight">Hardeep Kumar</a>
    <NavTrack :items="items" :active-id="activeId" @select="goToSection" />
  </nav>

  <!-- Mobile: wordmark corner (after the hero, whose h1 already shows the name) and bottom bar. The padding
       is the tap target (about 48px tall); the negative offsets keep the text where it was. -->
  <a
    href="/#horizon"
    class="fixed left-[calc(6vw-0.75rem)] top-[0.125rem] z-50 px-3 py-3.5 font-display text-sm font-bold tracking-tight transition-opacity duration-300 md:hidden"
    @click.prevent="goToSection('horizon')"
    :class="activeId === 'horizon' ? 'pointer-events-none opacity-0' : 'opacity-100'"
  >
    Hardeep Kumar
  </a>
  <nav
    class="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-50 -translate-x-1/2 rounded-full border border-border bg-background/70 p-0.5 backdrop-blur-md md:hidden"
  >
    <NavTrack :items="items" :active-id="activeId" stacked @select="goToSection" />
  </nav>
</template>
