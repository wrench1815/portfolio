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
// TEMP: preview the CSS poster by hiding the shader. Remove with the button below.
const tmpPoster = ref(false)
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
    <!-- TEMP: remove once the poster is signed off. -->
    <button
      type="button"
      class="fixed bottom-4 left-4 z-50 rounded-full border border-border bg-card/80 px-4 py-2 text-xs text-foreground backdrop-blur"
      @click="tmpPoster = !tmpPoster"
    >
      {{ tmpPoster ? 'Show shader' : 'Show poster' }}
    </button>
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
          <div class="poster-nebula" aria-hidden="true" />
          <div class="poster-stars poster-stars-far" aria-hidden="true" />
          <div class="poster-stars poster-stars-near" aria-hidden="true" />
          <div class="poster-arc" aria-hidden="true" />
          <div class="poster-flare" aria-hidden="true" />
          <div class="poster-disk" aria-hidden="true" />
          <div class="poster-grain" aria-hidden="true" />
          <HorizonHero v-if="ready && !tmpPoster" :key="quality" :quality="quality === 'off' ? 'auto' : quality" :still="quality === 'off'" />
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
/* Poster shown before the shader is ready and when WebGL2 is missing. Pure CSS, no raster:
   a nebula, two parallax star layers, a Doppler-biased lensed disk band, a photon ring and a
   breathing halo. Every layer paints before the canvas, so the shader always covers it. */
/* --hole-x/--hole-y are also read by HorizonHero to place the shader's hole. */
.hero-fallback {
  --hole-x: 72%;
  --hole-y: 42%;
  background: var(--sp-bg);
}
.hero-fallback::before,
.poster-nebula,
.poster-stars,
.poster-arc,
.poster-flare,
.poster-disk,
.poster-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.hero-fallback::before {
  content: '';
  background:
    radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 10.9%, rgb(255 236 200 / 0.95) 11.3%, rgb(255 170 70 / 0.6) 11.9%, transparent 13%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), #000 0 11%, transparent 11.4%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), color-mix(in srgb, var(--sp-accent) 30%, transparent) 11.4%, color-mix(in srgb, var(--sp-tertiary) 38%, transparent) 16%, color-mix(in srgb, var(--sp-tertiary) 12%, transparent) 28%, transparent 40%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), color-mix(in srgb, var(--sp-main) 24%, transparent), transparent 58%);
  animation: poster-breathe 7s ease-in-out infinite;
  transform-origin: var(--hole-x) var(--hole-y);
}
.poster-nebula {
  background:
    radial-gradient(ellipse 55% 45% at 12% 18%, color-mix(in srgb, var(--sp-main) 20%, transparent), transparent 70%),
    radial-gradient(ellipse 45% 40% at 88% 85%, color-mix(in srgb, var(--sp-tertiary) 16%, transparent), transparent 70%),
    radial-gradient(ellipse 40% 30% at 35% 90%, color-mix(in srgb, var(--sp-accent) 9%, transparent), transparent 70%);
  animation: poster-nebula 40s ease-in-out infinite alternate;
}
.poster-stars-far {
  background:
    radial-gradient(1.5px 1.5px at 165px 77px, rgb(255 190 240 / 0.27), transparent),
    radial-gradient(1px 1px at 48px 187px, rgb(255 214 160 / 0.33), transparent),
    radial-gradient(1.5px 1.5px at 44px 222px, rgb(255 255 255 / 0.33), transparent),
    radial-gradient(1px 1px at 217px 30px, rgb(255 255 255 / 0.47), transparent),
    radial-gradient(1.5px 1.5px at 31px 295px, rgb(255 255 255 / 0.59), transparent),
    radial-gradient(1px 1px at 23px 285px, rgb(255 255 255 / 0.4), transparent),
    radial-gradient(1px 1px at 60px 292px, rgb(255 214 160 / 0.54), transparent),
    radial-gradient(1px 1px at 92px 52px, rgb(255 255 255 / 0.28), transparent),
    radial-gradient(1px 1px at 32px 288px, rgb(255 214 160 / 0.32), transparent),
    radial-gradient(1.5px 1.5px at 218px 160px, rgb(255 214 160 / 0.57), transparent),
    radial-gradient(1px 1px at 185px 153px, rgb(255 255 255 / 0.49), transparent),
    radial-gradient(1px 1px at 124px 41px, rgb(255 214 160 / 0.42), transparent),
    radial-gradient(1px 1px at 175px 229px, rgb(255 214 160 / 0.59), transparent),
    radial-gradient(1.5px 1.5px at 60px 262px, rgb(255 255 255 / 0.51), transparent),
    radial-gradient(1.5px 1.5px at 77px 250px, rgb(255 255 255 / 0.59), transparent),
    radial-gradient(1px 1px at 39px 285px, rgb(255 255 255 / 0.49), transparent),
    radial-gradient(1.5px 1.5px at 254px 296px, rgb(255 255 255 / 0.54), transparent),
    radial-gradient(1px 1px at 138px 242px, rgb(255 255 255 / 0.51), transparent),
    radial-gradient(1.5px 1.5px at 158px 295px, rgb(255 255 255 / 0.5), transparent),
    radial-gradient(1.5px 1.5px at 177px 11px, rgb(255 255 255 / 0.31), transparent),
    radial-gradient(1px 1px at 59px 252px, rgb(255 255 255 / 0.52), transparent),
    radial-gradient(1.5px 1.5px at 66px 126px, rgb(190 255 245 / 0.57), transparent),
    radial-gradient(1px 1px at 254px 41px, rgb(190 255 245 / 0.39), transparent),
    radial-gradient(1.5px 1.5px at 142px 70px, rgb(255 214 160 / 0.35), transparent),
    radial-gradient(1.5px 1.5px at 212px 183px, rgb(255 255 255 / 0.3), transparent),
    radial-gradient(1px 1px at 90px 77px, rgb(255 190 240 / 0.33), transparent);
  background-size: 260px 300px;
  animation: poster-drift-far 180s linear infinite;
}
.poster-stars-near {
  background:
    radial-gradient(2px 2px at 248px 301px, rgb(255 255 255 / 0.63), transparent),
    radial-gradient(2px 2px at 74px 214px, rgb(255 214 160 / 0.75), transparent),
    radial-gradient(1.5px 1.5px at 64px 353px, rgb(190 255 245 / 0.9), transparent),
    radial-gradient(2.5px 2.5px at 399px 348px, rgb(190 255 245 / 0.68), transparent),
    radial-gradient(2.5px 2.5px at 53px 246px, rgb(255 255 255 / 0.59), transparent),
    radial-gradient(2px 2px at 106px 225px, rgb(255 255 255 / 0.65), transparent),
    radial-gradient(1.5px 1.5px at 26px 52px, rgb(255 214 160 / 0.57), transparent),
    radial-gradient(1.5px 1.5px at 51px 186px, rgb(255 255 255 / 0.89), transparent),
    radial-gradient(2px 2px at 314px 192px, rgb(255 190 240 / 0.61), transparent),
    radial-gradient(2px 2px at 177px 308px, rgb(190 255 245 / 0.56), transparent),
    radial-gradient(2.5px 2.5px at 249px 238px, rgb(190 255 245 / 0.64), transparent),
    radial-gradient(2px 2px at 73px 52px, rgb(255 190 240 / 0.62), transparent),
    radial-gradient(1.5px 1.5px at 354px 82px, rgb(255 255 255 / 0.93), transparent),
    radial-gradient(2px 2px at 270px 185px, rgb(255 190 240 / 0.74), transparent);
  background-size: 420px 380px;
  animation: poster-drift-near 90s linear infinite, poster-twinkle 5s ease-in-out infinite;
}
/* Lensed arcs: the far side of the disk bent over and under the shadow. The ring is masked
   away near the equator, so only the top and bottom caps remain. */
.poster-arc {
  background:
    radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 11%, rgb(255 252 240 / 1) 11.7%, rgb(255 205 110 / 0.95) 13.5%, rgb(255 120 40 / 0.7) 16.5%, rgb(242 0 204 / 0.45) 20%, transparent 26%);
  mask-image: linear-gradient(180deg, #000 calc(var(--hole-y) - 12%), rgb(0 0 0 / 0.35) calc(var(--hole-y) - 4%), transparent calc(var(--hole-y) - 0.5%), transparent calc(var(--hole-y) + 0.5%), rgb(0 0 0 / 0.3) calc(var(--hole-y) + 4%), rgb(0 0 0 / 0.65) calc(var(--hole-y) + 12%));
  animation: poster-shimmer 8s ease-in-out infinite;
}
/* Anamorphic flare: a wide, very thin horizontal streak through the hole. */
.poster-flare {
  background: linear-gradient(90deg, transparent 5%, rgb(255 200 130 / 0.1) 35%, rgb(255 244 224 / 0.4) var(--hole-x), rgb(255 200 130 / 0.1) 85%, transparent);
  transform-origin: var(--hole-x) var(--hole-y);
  transform: rotate(-7deg) scaleY(0.012);
  filter: blur(2px);
  opacity: 0.8;
}
/* Lensed accretion band: a circle gradient squashed flat and tilted, brighter on the approaching
   side, with a hot spot, layered core, mid glow and wide magenta fringe. */
.poster-disk {
  background:
    radial-gradient(circle at calc(var(--hole-x) + 7%) var(--hole-y), rgb(255 255 245 / 0.95), transparent 4%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), rgb(255 248 232 / 1) 0 8.5%, rgb(255 190 90 / 0.95) 12%, rgb(255 120 40 / 0.7) 17%, rgb(242 0 204 / 0.4) 25%, transparent 40%);
  transform-origin: var(--hole-x) var(--hole-y);
  transform: rotate(-7deg) scaleY(0.085);
  mask-image: linear-gradient(90deg, rgb(0 0 0 / 0.25), #000 var(--hole-x), rgb(0 0 0 / 0.6));
  filter: blur(0.5px);
  animation: poster-shimmer 6s ease-in-out infinite;
}
/* Warm specks streaming along the disk (reads as orbiting matter). */
.poster-grain {
  background:
    radial-gradient(2.6px 2.6px at 231px 143px, rgb(255 120 220 / 0.65), transparent),
    radial-gradient(2.6px 2.6px at 300px 48px, rgb(255 120 220 / 0.73), transparent),
    radial-gradient(2.6px 2.6px at 95px 24px, rgb(255 150 60 / 0.44), transparent),
    radial-gradient(2.6px 2.6px at 275px 10px, rgb(255 120 220 / 0.93), transparent),
    radial-gradient(2.6px 2.6px at 334px 157px, rgb(255 244 224 / 0.85), transparent),
    radial-gradient(2.6px 2.6px at 32px 15px, rgb(255 190 100 / 0.88), transparent),
    radial-gradient(2.6px 2.6px at 307px 7px, rgb(255 150 60 / 0.61), transparent),
    radial-gradient(2.6px 2.6px at 100px 132px, rgb(255 150 60 / 0.65), transparent),
    radial-gradient(2.6px 2.6px at 339px 21px, rgb(255 150 60 / 0.59), transparent),
    radial-gradient(2.6px 2.6px at 282px 21px, rgb(255 150 60 / 0.8), transparent),
    radial-gradient(2.6px 2.6px at 262px 73px, rgb(255 244 224 / 0.69), transparent),
    radial-gradient(2.6px 2.6px at 55px 102px, rgb(255 150 60 / 0.58), transparent),
    radial-gradient(2.6px 2.6px at 8px 0px, rgb(255 190 100 / 0.91), transparent),
    radial-gradient(2.6px 2.6px at 26px 120px, rgb(255 120 220 / 0.6), transparent),
    radial-gradient(2.6px 2.6px at 289px 50px, rgb(255 150 60 / 0.4), transparent),
    radial-gradient(2.6px 2.6px at 170px 3px, rgb(255 244 224 / 0.43), transparent),
    radial-gradient(2.6px 2.6px at 51px 2px, rgb(255 120 220 / 0.83), transparent),
    radial-gradient(2.6px 2.6px at 90px 143px, rgb(255 120 220 / 0.66), transparent),
    radial-gradient(2.6px 2.6px at 67px 107px, rgb(255 244 224 / 0.59), transparent),
    radial-gradient(2.6px 2.6px at 108px 0px, rgb(255 150 60 / 0.95), transparent),
    radial-gradient(2.6px 2.6px at 10px 53px, rgb(255 120 220 / 0.95), transparent),
    radial-gradient(2.6px 2.6px at 308px 147px, rgb(255 244 224 / 0.94), transparent),
    radial-gradient(2.6px 2.6px at 109px 113px, rgb(255 244 224 / 0.81), transparent),
    radial-gradient(2.6px 2.6px at 168px 75px, rgb(255 244 224 / 0.39), transparent),
    radial-gradient(2.6px 2.6px at 106px 149px, rgb(255 244 224 / 0.71), transparent),
    radial-gradient(2.6px 2.6px at 190px 159px, rgb(255 190 100 / 0.93), transparent),
    radial-gradient(2.6px 2.6px at 247px 147px, rgb(255 120 220 / 0.46), transparent),
    radial-gradient(2.6px 2.6px at 78px 79px, rgb(255 190 100 / 0.79), transparent),
    radial-gradient(2.6px 2.6px at 81px 141px, rgb(255 120 220 / 0.88), transparent),
    radial-gradient(2.6px 2.6px at 309px 20px, rgb(255 244 224 / 0.41), transparent),
    radial-gradient(2.6px 2.6px at 19px 131px, rgb(255 190 100 / 0.79), transparent),
    radial-gradient(2.6px 2.6px at 200px 65px, rgb(255 120 220 / 0.53), transparent),
    radial-gradient(2.6px 2.6px at 89px 17px, rgb(255 190 100 / 0.64), transparent),
    radial-gradient(2.6px 2.6px at 334px 157px, rgb(255 244 224 / 0.52), transparent),
    radial-gradient(2.6px 2.6px at 104px 4px, rgb(255 150 60 / 0.6), transparent),
    radial-gradient(2.6px 2.6px at 127px 15px, rgb(255 190 100 / 0.52), transparent),
    radial-gradient(2.6px 2.6px at 271px 146px, rgb(255 244 224 / 0.57), transparent),
    radial-gradient(2.6px 2.6px at 230px 84px, rgb(255 190 100 / 0.7), transparent),
    radial-gradient(2.6px 2.6px at 9px 121px, rgb(255 150 60 / 0.93), transparent),
    radial-gradient(2.6px 2.6px at 10px 153px, rgb(255 120 220 / 0.39), transparent),
    radial-gradient(2.6px 2.6px at 159px 81px, rgb(255 244 224 / 0.4), transparent),
    radial-gradient(2.6px 2.6px at 279px 94px, rgb(255 190 100 / 0.83), transparent),
    radial-gradient(2.6px 2.6px at 174px 90px, rgb(255 120 220 / 0.89), transparent),
    radial-gradient(2.6px 2.6px at 213px 7px, rgb(255 244 224 / 0.72), transparent),
    radial-gradient(2.6px 2.6px at 195px 97px, rgb(255 244 224 / 0.72), transparent),
    radial-gradient(2.6px 2.6px at 41px 23px, rgb(255 150 60 / 0.88), transparent);
  background-size: 360px 160px;
  transform-origin: var(--hole-x) var(--hole-y);
  transform: rotate(-7deg);
  mask-image: radial-gradient(ellipse 30% 4.5% at var(--hole-x) var(--hole-y), #000 30%, transparent 100%);
  animation: poster-orbit 14s linear infinite;
}
@keyframes poster-orbit {
  to {
    background-position: -360px 0;
  }
}
@keyframes poster-breathe {
  50% {
    opacity: 0.82;
    transform: scale(1.03);
  }
}
@keyframes poster-shimmer {
  50% {
    opacity: 0.8;
  }
}
@keyframes poster-nebula {
  to {
    transform: translate3d(-1.5%, 1%, 0) scale(1.05);
  }
}
@keyframes poster-twinkle {
  50% {
    opacity: 0.55;
  }
}
@keyframes poster-drift-far {
  to {
    background-position: -260px 300px;
  }
}
@keyframes poster-drift-near {
  to {
    background-position: -420px 380px;
  }
}
@media (max-width: 1023px) {
  .hero-fallback {
    --hole-x: 50%;
    --hole-y: 30%;
  }
}
</style>

