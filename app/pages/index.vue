<script setup lang="ts">
import {
  RiArrowDownLine,
  RiArrowRightUpLine,
  RiGamepadFill,
  RiGithubFill,
  RiPaletteLine,
  RiTwitterXFill,
} from '@remixicon/vue'

const { settings, quality, ready } = useHeroSettings()
const tagline = 'I build things: websites, games, the occasional AI experiment.'.split(' ')

useSeoMeta({
  title: 'Websites, games and AI experiments',
  description:
    'Hardeep Kumar writes software: websites, games, and AI things that run on his own machine. Based in Jammu.',
})

const built = [
  {
    title: 'A maze game',
    text: 'Dead End Dailies is on itch.io. You run around a maze eating orbs while bots chase you. Got a pile more games on my drive, none finished.',
    href: 'https://wrench1815.itch.io/dead-end-dailies',
    cta: 'Play on itch.io',
  },
  {
    title: 'Stable Diffusion models',
    text: 'I make Stable Diffusion models and put them on Civitai. Luminaverse, Fantasm and Arc en Gowns are the best known. I also run LLMs on my own machine and try odd things with them. Nobody can explain what those do, me included.',
    href: 'https://civitai.com/user/wrench1815',
    cta: 'Civitai profile',
  },
  {
    title: 'Inforum',
    text: 'A forum for students at my college. I wrote the backend in ASP.NET.',
    href: 'https://github.com/wrench1815/InforumBackend',
    cta: 'GitHub',
  },
  {
    title: 'Upasthiti',
    text: 'Attendance tracking for a whole state. Django backend. Never finished.',
    href: 'https://github.com/wrench1815/upasthiti_api',
    cta: 'GitHub',
  },
  {
    title: 'This site',
    text: 'The black hole is the reason it exists.',
    stack: 'Nuxt, Tailwind, GSAP, ogl',
    href: 'https://github.com/wrench1815/portfolio',
    cta: 'GitHub',
  },
]


const links = [
  { label: 'GitHub', href: 'https://github.com/wrench1815', icon: RiGithubFill },
  { label: 'Civitai', href: 'https://civitai.com/user/wrench1815', icon: RiPaletteLine },
  { label: 'itch.io', href: 'https://wrench1815.itch.io', icon: RiGamepadFill },
  { label: 'Twitter / X', href: 'https://twitter.com/wrench1815', icon: RiTwitterXFill },
]
</script>

<template>
  <div>
    <HeroSettings />
    <HeroPull :enabled="settings.pull" />
    <main>
      <!-- 1. Horizon -->
      <section id="horizon" class="relative flex min-h-screen items-end overflow-hidden px-[6vw] pb-[12vh] pt-32">
        <!--
          Mount point for the ogl canvas (landing-page.md). The CSS gradient is the still frame for
          load time and when WebGL2 is missing or the context is lost.
        -->
        <div
          data-hero-canvas
          class="hero-fallback absolute inset-0"
        >
          <HorizonHero v-if="ready" :key="quality" :quality="quality === 'off' ? 'auto' : quality" :still="quality === 'off'" />
        </div>
        <div
          class="relative max-w-5xl transition-[opacity,filter] duration-700"
          :class="settings.hideText ? 'pointer-events-none opacity-0 blur-md' : ''"
        >
          <HeroName class="block font-display text-[clamp(2.75rem,10vw,9rem)] font-extrabold leading-[0.95] tracking-tight" />
          <p class="mt-8 max-w-xl text-lg text-muted-foreground sm:text-xl" :aria-label="tagline.join(' ')">
            <span v-for="(w, i) in tagline" :key="i" data-pull aria-hidden="true" class="inline-block whitespace-pre">{{ w + ' ' }}</span>
          </p>
          <a
            href="#about"
            data-pull
            class="mt-10 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-accent-foreground transition-colors hover:bg-[var(--sp-accent-hover)]"
          >
            Fall in
            <RiArrowDownLine class="size-5" />
          </a>
        </div>
      </section>

      <!-- 2. About -->
      <section id="about" class="px-[6vw] py-32">
        <div class="mx-auto grid max-w-5xl gap-12 md:grid-cols-[1fr_auto] md:gap-20">
          <div>
            <h2 class="font-display text-3xl font-bold tracking-tight sm:text-4xl">About</h2>
            <p class="mt-8 max-w-[34rem] text-lg leading-relaxed">
              Hardeep Kumar. I write software: websites, games, and AI things that run on my own machine. Django and
              Python first, then Vue and Nuxt. A game on itch.io. Local LLMs and Stable Diffusion when I'm curious what
              they'll do. Based in Jammu.
            </p>
          </div>
          <!-- Owner's AI-generated image, source: https://civitai.com/images/25126355 -->
          <NuxtImg
            src="/avatar.webp"
            alt="An image I generated with Stable Diffusion"
            width="176"
            height="257"
            class="h-auto w-36 rounded-lg border border-border md:w-44"
          />
        </div>
      </section>

      <!-- 3. Things I've built -->
      <section id="built" class="px-[6vw] py-32">
        <div class="mx-auto max-w-5xl">
          <h2 class="font-display text-3xl font-bold tracking-tight sm:text-4xl">Things I've built</h2>
          <ul class="mt-12 border-t border-border">
            <li v-for="item in built" :key="item.title">
              <component
                :is="item.href ? 'a' : 'div'"
                :href="item.href"
                :target="item.href ? '_blank' : undefined"
                :rel="item.href ? 'noopener' : undefined"
                class="group grid gap-3 border-b border-border px-2 py-8 transition-colors md:grid-cols-[14rem_1fr_9rem] md:gap-10"
                :class="item.href ? 'hover:bg-card' : ''"
              >
                <h3 class="font-display text-lg font-semibold">{{ item.title }}</h3>
                <div>
                  <p class="max-w-xl leading-relaxed">{{ item.text }}</p>
                  <p v-if="item.stack" class="mt-3 text-sm text-muted-foreground">{{ item.stack }}</p>
                </div>
                <span
                  v-if="item.href"
                  class="inline-flex items-start gap-1 text-sm font-semibold text-[var(--sp-accent)] md:justify-end"
                >
                  {{ item.cta }}
                  <RiArrowRightUpLine class="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </component>
            </li>
          </ul>
        </div>
      </section>

      <!-- 4. Now -->
      <section id="now" class="px-[6vw] pb-8 pt-16">
        <div class="mx-auto max-w-5xl">
          <h2 class="font-display text-3xl font-bold tracking-tight sm:text-4xl">Now</h2>
          <p class="mt-8 text-lg">Building this site.</p>
          <p class="mt-3 text-sm text-muted-foreground">Updated December 2026</p>
        </div>
      </section>

      <!-- 5. Writing -->
      <section id="writing" class="px-[6vw] py-16">
        <div class="mx-auto max-w-5xl">
          <h2 class="font-display text-3xl font-bold tracking-tight sm:text-4xl">Writing</h2>
          <!-- Reserved slot: latest posts replace this line once the blog exists. -->
          <div class="mt-8 min-h-12">
            <p class="text-lg text-muted-foreground">Nothing yet.</p>
          </div>
        </div>
      </section>

      <!-- 6. Find me -->
      <section id="find-me" class="px-[6vw] py-32">
        <div class="mx-auto max-w-5xl">
          <h2 class="font-display text-3xl font-bold tracking-tight sm:text-4xl">Find me</h2>

          <!--
            The links orbit the avatar. A light streak runs from each icon to the centre along a curved path
            that has no line of its own, so the line only exists while the light passes. Hovering an icon pauses the ring, holds its beam on and shows its name.
          -->
          <div class="group/orbit relative mx-auto mt-16 grid size-[min(78vw,24rem)] place-items-center">
            <!-- Owner's AI-generated image, source: https://civitai.com/images/25126355 -->
            <span class="relative z-10 block size-20 animate-blob overflow-hidden border border-border bg-card shadow-[0_0_40px_color-mix(in_srgb,var(--sp-main)_40%,transparent)]">
              <NuxtImg src="/avatar.webp" alt="" width="80" height="117" class="block size-full object-cover object-top" />
            </span>

            <ul class="absolute inset-0 animate-orbit group-has-[a:hover]/orbit:[animation-play-state:paused]">
              <li
                v-for="(link, i) in links"
                :key="link.label"
                class="group/item pointer-events-none absolute inset-0"
                :style="{ transform: `rotate(${45 + i * 90}deg)` }"
              >
                <!-- Curved spoke, icon (top) to avatar (centre). No base stroke: only the travelling dash shows. -->
                <svg
                  viewBox="0 0 100 100"
                  class="pointer-events-none absolute inset-0 size-full overflow-visible"
                  :class="i % 2 ? '-scale-x-100' : ''"
                  fill="none"
                >
                  <defs>
                    <linearGradient :id="`beam-grad-${i}`" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="50">
                      <stop offset="0" style="stop-color: var(--sp-accent)" />
                      <stop offset="1" style="stop-color: var(--sp-main)" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M50 0 C 86 12, 14 38, 50 50"
                    pathLength="100"
                    :stroke="`url(#beam-grad-${i})`"
                    stroke-width="0.9"
                    stroke-linecap="round"
                    stroke-dasharray="34 200"
                    stroke-dashoffset="34"
                    class="animate-beam [animation-fill-mode:backwards] transition-opacity duration-200 group-has-[a:hover]/orbit:opacity-0"
                    :style="{ animationDelay: `${i * 0.8}s` }"
                  />
                  <!-- Held line: drawn from the icon to the avatar while the icon is hovered. -->
                  <path
                    d="M50 0 C 86 12, 14 38, 50 50"
                    pathLength="100"
                    :stroke="`url(#beam-grad-${i})`"
                    stroke-width="0.9"
                    stroke-linecap="round"
                    stroke-dasharray="100 100"
                    stroke-dashoffset="100"
                    class="transition-[stroke-dashoffset] duration-500 ease-out group-hover/item:[stroke-dashoffset:0]"
                  />
                </svg>
                <div class="pointer-events-auto absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 hover:z-20">
                  <div :style="{ transform: `rotate(${-(45 + i * 90)}deg)` }">
                    <div class="relative animate-orbit-reverse group-has-[a:hover]/orbit:[animation-play-state:paused]">
                    <a
                      :href="link.href"
                      target="_blank"
                      rel="noopener"
                      :aria-label="link.label"
                      :style="{ animationDelay: `${-i * 2.3}s` }"
                      class="grid size-12 animate-blob place-items-center border border-border bg-card text-muted-foreground transition-[scale,color,border-color] duration-200 hover:scale-125 hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] sm:size-14"
                    >
                      <component :is="link.icon" class="size-6" />
                    </a>
                    <!-- Upright label under its icon, shown on hover. -->
                    <span class="pointer-events-none absolute left-1/2 top-full mt-3 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-xs text-[var(--sp-accent)] opacity-0 transition-opacity duration-200 group-hover/item:opacity-100">
                      {{ link.label }}
                    </span>
                    </div>
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>

  </div>
</template>

<style scoped>
/* Static still frame: a dark void, a thin orange-to-magenta ring and a teal glow. */
/* --hole-x/--hole-y are also read by HorizonHero to place the shader's hole. */
.hero-fallback {
  --hole-x: 72%;
  --hole-y: 42%;
  background:
    radial-gradient(circle at var(--hole-x) var(--hole-y), #000 0 11%, transparent 11.4%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), color-mix(in srgb, var(--sp-accent) 70%, transparent) 11.4%, color-mix(in srgb, var(--sp-tertiary) 35%, transparent) 14%, transparent 22%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), color-mix(in srgb, var(--sp-main) 22%, transparent), transparent 55%),
    var(--sp-bg);
}
@media (max-width: 1023px) {
  .hero-fallback {
    --hole-x: 50%;
    --hole-y: 30%;
  }
}
</style>

