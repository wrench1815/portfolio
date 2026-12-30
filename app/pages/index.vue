<script setup lang="ts">
import {
  RiArrowDownLine,
  RiArrowRightUpLine,
  RiGamepadFill,
  RiGithubFill,
  RiPaletteLine,
  RiTwitterXFill,
} from '@remixicon/vue'

import { gsap } from 'gsap'

const { settings, quality, ready } = useHeroSettings()
const posterEl = ref<HTMLElement>()

// Mouse parallax for the CSS poster (mouse only, like the shader's camera orbit). Writes --px/--py in -1..1.
onMounted(() => {
  const el = posterEl.value
  if (!el || !matchMedia('(pointer: fine)').matches) return
  const qx = gsap.quickTo(el, '--px', { duration: 1.4, ease: 'power3.out' })
  const qy = gsap.quickTo(el, '--py', { duration: 1.4, ease: 'power3.out' })
  const move = (e: PointerEvent) => {
    qx((e.clientX / window.innerWidth - 0.5) * 2)
    qy((e.clientY / window.innerHeight - 0.5) * 2)
  }
  window.addEventListener('pointermove', move, { passive: true })
  onBeforeUnmount(() => window.removeEventListener('pointermove', move))
})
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
      <section id="horizon" class="relative flex min-h-svh items-end overflow-hidden px-[6vw] pb-[12svh] pt-32">
        <!--
          Mount point for the ogl canvas (landing-page.md). The CSS gradient is the still frame for
          load time and when WebGL2 is missing or the context is lost.
        -->
        <div
          ref="posterEl"
          data-hero-canvas
          class="hero-fallback absolute inset-0"
        >
          <div class="poster-sky" aria-hidden="true" />
          <div class="poster-nebula" aria-hidden="true" />
          <div class="poster-stars poster-stars-far" aria-hidden="true" />
          <div class="poster-stars poster-stars-near" aria-hidden="true" />
          <div class="poster-rings poster-rings-a" aria-hidden="true" />
          <div class="poster-rings poster-rings-b" aria-hidden="true" />
          <div class="poster-disk" aria-hidden="true"><div class="poster-disk-spin" /></div>
          <div class="poster-occlude" aria-hidden="true" />
          <HorizonHero v-if="ready && quality !== 'off'" :key="quality" :quality="quality === 'still' ? 'auto' : quality" :still="quality === 'still'" />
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
/* The poster is the "Off" setting and the placeholder until the shader is ready (or when WebGL2 is
   missing). Flat vector black hole in pure CSS, no raster: concentric rings, a tilted disk of ellipse
   rings, a teal haze and a faint nebula over the shader's own base colour, static stars, and mouse
   parallax (--px/--py, set in the script). Every layer paints before the canvas, so the shader covers it. */
/* --hole-x/--hole-y are also read by HorizonHero to place the shader's hole. */
.hero-fallback {
  --hole-x: 72%;
  --hole-y: 42%;
  --px: 0;
  --py: 0;
  background: var(--sp-bg);
}
.hero-fallback::before,
.poster-sky,
.poster-nebula,
.poster-stars,
.poster-rings,
.poster-disk,
.poster-disk-spin,
.poster-occlude {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
/* Layers that move with the mouse bleed past the edges so translation never shows a seam. */
.poster-sky,
.poster-stars {
  inset: -30px;
}
/* Shadow and the solid photon ring. */
.hero-fallback::before {
  content: '';
  background: radial-gradient(circle at var(--hole-x) var(--hole-y), #000 0 10.7%, transparent 10.8%, rgb(255 244 224 / 1) 10.8%, rgb(255 244 224 / 1) 11.3%, transparent 11.31%);
}
.poster-sky {
  background:
    radial-gradient(ellipse 22% 9% at 18% 78%, rgb(0 194 168 / 0.2), transparent 70%),
    radial-gradient(ellipse 26% 10% at 38% 62%, rgb(242 0 204 / 0.11), transparent 70%),
    radial-gradient(ellipse 30% 11% at 56% 46%, rgb(0 194 168 / 0.22), transparent 70%),
    radial-gradient(ellipse 24% 9% at 76% 30%, rgb(242 139 0 / 0.1), transparent 70%),
    radial-gradient(ellipse 26% 10% at 92% 16%, rgb(0 194 168 / 0.18), transparent 70%);
  transform: translate(calc(var(--px) * -3px), calc(var(--py) * -3px));
}
/* Teal haze around the hole with faint dark ripple bands, like the shader's lensed sky. */
.poster-nebula {
  background:
    repeating-radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 0 3%, rgb(0 0 0 / 0.07) 3% 5.5%),
    radial-gradient(circle at var(--hole-x) var(--hole-y), rgb(0 194 168 / 0.42) 11%, rgb(0 194 168 / 0.22) 20%, rgb(0 194 168 / 0.08) 38%, transparent 58%);
  mask-image: radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 0 10.8%, #000 11.5%, #000 24%, transparent 58%);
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
  transform: translate(calc(var(--px) * -6px), calc(var(--py) * -6px));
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
  transform: translate(calc(var(--px) * -16px), calc(var(--py) * -14px));
}
/* Concentric rings, solid, with stroke thickness varying around each: the outer edge is cut by a
   circle shifted off-centre (the mask), so the thick side shows the spin. Opposite directions, compositor-only. */
.poster-rings {
  transform-origin: var(--hole-x) var(--hole-y);
}
.poster-rings-a {
  background: radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 0, transparent 12.60%, rgb(255 170 70 / 0.95) 12.60%, rgb(255 170 70 / 0.95) 13.85%, transparent 13.85%, transparent 14.60%, rgb(242 120 40 / 0.85) 14.60%, rgb(242 120 40 / 0.85) 15.85%, transparent 15.85%, transparent 17.00%, rgb(242 0 204 / 0.7) 17.00%, rgb(242 0 204 / 0.7) 18.25%, transparent 18.25%);
  mask-image: radial-gradient(circle at calc(var(--hole-x) + 0.35%) calc(var(--hole-y) + 0%), #000 13.15%, transparent 13.15%, transparent 13.85%, #000 13.85%, #000 15.15%, transparent 15.15%, transparent 15.85%, #000 15.85%, #000 17.55%, transparent 17.55%, transparent 18.25%, #000 18.25%);
  animation: poster-spin 70s linear infinite;
}
.poster-rings-b {
  background: radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 0, transparent 19.80%, rgb(242 0 204 / 0.45) 19.80%, rgb(242 0 204 / 0.45) 20.95%, transparent 20.95%, transparent 23.00%, rgb(0 194 168 / 0.4) 23.00%, rgb(0 194 168 / 0.4) 24.15%, transparent 24.15%, transparent 26.80%, rgb(0 194 168 / 0.25) 26.80%, rgb(0 194 168 / 0.25) 27.95%, transparent 27.95%);
  mask-image: radial-gradient(circle at calc(var(--hole-x) + 0%) calc(var(--hole-y) + 0.55%), #000 20.25%, transparent 20.25%, transparent 20.95%, #000 20.95%, #000 23.45%, transparent 23.45%, transparent 24.15%, #000 24.15%, #000 27.25%, transparent 27.25%, transparent 27.95%, #000 27.95%);
  animation: poster-spin 110s linear infinite reverse;
}
@keyframes poster-spin {
  to {
    transform: rotate(360deg);
  }
}
/* Tilted disk: the wrapper tilts and squashes, the inner layer spins, so the thick and thin sides orbit along the ellipse. */
.poster-disk {
  mask-image: linear-gradient(90deg, rgb(0 0 0 / 0.45), #000 var(--hole-x), rgb(0 0 0 / 0.8));
  transform-origin: var(--hole-x) var(--hole-y);
  transform: rotate(calc(-7deg + var(--px) * 3deg)) scaleY(calc(0.15 - var(--py) * 0.05));
}
/* The cursor opens and rolls the disk, like the shader's orbit. */
.poster-disk-spin {
  background: radial-gradient(circle at var(--hole-x) var(--hole-y), transparent 0, transparent 12.00%, rgb(255 244 224 / 1) 12.00%, rgb(255 244 224 / 1) 13.80%, transparent 13.80%, transparent 14.60%, rgb(255 190 100 / 1) 14.60%, rgb(255 190 100 / 1) 16.40%, transparent 16.40%, transparent 17.60%, rgb(255 150 60 / 0.9) 17.60%, rgb(255 150 60 / 0.9) 19.40%, transparent 19.40%, transparent 21.00%, rgb(242 0 204 / 0.75) 21.00%, rgb(242 0 204 / 0.75) 22.80%, transparent 22.80%, transparent 25.00%, rgb(242 0 204 / 0.5) 25.00%, rgb(242 0 204 / 0.5) 26.80%, transparent 26.80%, transparent 29.50%, rgb(0 194 168 / 0.4) 29.50%, rgb(0 194 168 / 0.4) 31.30%, transparent 31.30%);
  mask-image: radial-gradient(circle at calc(var(--hole-x) + 0.5%) calc(var(--hole-y) + 0%), #000 12.90%, transparent 12.90%, transparent 13.80%, #000 13.80%, #000 15.50%, transparent 15.50%, transparent 16.40%, #000 16.40%, #000 18.50%, transparent 18.50%, transparent 19.40%, #000 19.40%, #000 21.90%, transparent 21.90%, transparent 22.80%, #000 22.80%, #000 25.90%, transparent 25.90%, transparent 26.80%, #000 26.80%, #000 30.40%, transparent 30.40%, transparent 31.30%, #000 31.30%);
  transform-origin: var(--hole-x) var(--hole-y);
  animation: poster-spin 45s linear infinite;
}
/* The far half of the disk passes behind the hole: cover the upper half of the shadow (along the
   disk's tilt) so only the front half shows across it. */
.poster-occlude {
  background: radial-gradient(circle at var(--hole-x) var(--hole-y), #000 0 10.7%, transparent 10.8%);
  mask-image: linear-gradient(180deg, #000 var(--hole-y), transparent var(--hole-y));
  transform-origin: var(--hole-x) var(--hole-y);
  transform: rotate(calc(-7deg + var(--px) * 3deg));
}
@media (max-width: 1023px) {
  .hero-fallback {
    --hole-x: 50%;
    --hole-y: 30%;
  }
}
</style>

