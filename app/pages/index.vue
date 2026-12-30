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
// Loading gate (HomeLoader): shown once per visit. The hero holds its intro until the tap.
const entered = useState('home-entered', () => false)
const heroReady = ref(false)
const pageLoaded = ref(false)
onMounted(async () => {
  await Promise.all([
    document.fonts.ready,
    new Promise((r) => (document.readyState === 'complete' ? r(0) : window.addEventListener('load', r, { once: true }))),
  ])
  pageLoaded.value = true
})
// With quality Off, or when the shader gave up or has no WebGL2, there is no shader to wait for.
const assetsReady = computed(
  () => pageLoaded.value && ready.value && (quality.value === 'off' || autoOff.value || heroReady.value),
)
// Auto can drop all the way to the poster when even a single frame is too slow; reset on any change.
const autoOff = ref(false)
// True once the shader canvas fully covers the poster: the poster then stops animating and updating.
const shaderLive = ref(false)
watch(quality, () => {
  autoOff.value = false
  shaderLive.value = false
})

// Parallax for the CSS poster, like the shader's camera orbit: the mouse on desktop, the gyroscope
// (heroTilt, utils/hero-tilt.ts) on touch. Writes --px/--py in -1..1.
onMounted(() => {
  const el = posterEl.value
  if (!el) return
  const qx = gsap.quickTo(el, '--px', { duration: 1.4, ease: 'power3.out' })
  const qy = gsap.quickTo(el, '--py', { duration: 1.4, ease: 'power3.out' })
  // Any mouse or pen, whatever the device reports as its primary pointer (touch screens on laptops).
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    qx((e.clientX / window.innerWidth - 0.5) * 2)
    qy((e.clientY / window.innerHeight - 0.5) * 2)
  }
  window.addEventListener('pointermove', move, { passive: true })
  onBeforeUnmount(() => window.removeEventListener('pointermove', move))
  // Phones and tablets only (touch is the primary input); touch-screen laptops keep the mouse.
  if (matchMedia('(pointer: coarse)').matches) {
    // Own smoothing instead of a tween per frame: no style writes once the value has settled, and
    // none at all while the poster is off-screen or the tab is hidden.
    let cx = 0
    let cy = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting
    })
    io.observe(el)
    const follow = (_t: number, dtMs: number) => {
      if (!heroTilt.on || !visible || shaderLive.value || document.hidden) return
      const k = 1 - Math.exp(-dtMs * 0.004)
      const nx = cx + (heroTilt.x - cx) * k
      const ny = cy + (heroTilt.y - cy) * k
      if (Math.abs(nx - cx) + Math.abs(ny - cy) < 0.002) return
      cx = nx
      cy = ny
      el.style.setProperty('--px', cx.toFixed(3))
      el.style.setProperty('--py', cy.toFixed(3))
    }
    gsap.ticker.add(follow)
    onBeforeUnmount(() => {
      gsap.ticker.remove(follow)
      io.disconnect()
    })
    watch(
      () => [ready.value, settings.value.tilt] as const,
      ([r, t]) => (r && t ? startHeroTilt() : stopHeroTilt()),
      { immediate: true },
    )
    onBeforeUnmount(stopHeroTilt)
  }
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
    <HomeLoader :ready="assetsReady" :entered="entered" @enter="entered = true" />
    <HeroSettings />
    <HeroPull :enabled="settings.pull" />
    <main>
      <!-- 1. Horizon -->
      <!-- The hero stays a dark window into space in both modes: .space + data-mode="dark" re-declares the dark tokens here. -->
      <section id="horizon" class="space relative flex min-h-svh items-end overflow-hidden !bg-transparent px-[6vw] pb-[12svh] pt-32" data-mode="dark">
        <!--
          Mount point for the ogl canvas (landing-page.md). The CSS gradient is the still frame for
          load time and when WebGL2 is missing or the context is lost.
        -->
        <div
          ref="posterEl"
          data-hero-canvas
          class="hero-fallback absolute inset-0"
          :class="{ 'poster-hidden': shaderLive }"
        >
          <div class="poster-stars poster-stars-far" aria-hidden="true" />
          <div class="poster-stars poster-stars-near" aria-hidden="true" />
          <PosterRings />
          <HorizonHero
            v-if="ready && quality !== 'off' && !autoOff"
            :key="quality"
            :quality="quality === 'still' ? 'auto' : quality"
            :still="quality === 'still'"
            :hold="!entered"
            @ready="heroReady = true"
            @off="((autoOff = true), (shaderLive = false))"
            @live="shaderLive = $event"
          />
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
  --hx: 0.72;
  --hy: 0.42;
  --px: 0;
  --py: 0;
  /* Same size as the shader's hole: HorizonHero sizes it from min(0.44 * height, 0.98 * distance to the nearer
     side). Everything around the hole is sized from --fv, derived from that, in container units, so it is
     right on the first paint (no script) and the poster and the shader swap without a size jump. Unregistered
     custom properties resolve where they are used, so only descendants may use them. */
  container-type: size;
  --rs: min(44cqh, 98cqw * min(var(--hx), 1 - var(--hx)));
  --fv: calc(var(--rs) * 2.81);
  /* Static scenery in one layer (haze, sky, base colour): fewer full-screen
     layers to composite on phones. */
  background:
    radial-gradient(ellipse 22% 9% at 18% 78%, rgb(0 194 168 / 0.2), transparent 70%),
    radial-gradient(ellipse 26% 10% at 38% 62%, rgb(242 0 204 / 0.11), transparent 70%),
    radial-gradient(ellipse 30% 11% at 56% 46%, rgb(0 194 168 / 0.22), transparent 70%),
    radial-gradient(ellipse 24% 9% at 76% 30%, rgb(242 139 0 / 0.1), transparent 70%),
    radial-gradient(ellipse 26% 10% at 92% 16%, rgb(0 194 168 / 0.18), transparent 70%),
    var(--sp-bg);
}
.poster-stars {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
/* Layers that move with the mouse bleed past the edges so translation never shows a seam. */
.poster-stars {
  inset: -30px;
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
  will-change: transform;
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
  will-change: transform;
}
/* Once the shader fully covers the poster, drop it from rendering (no animations, no compositing). */
.poster-hidden > :not(canvas) {
  display: none;
}
@media (max-width: 1023px) {
  .hero-fallback {
    --hole-x: 50%;
    --hole-y: 30%;
    --hx: 0.5;
    --hy: 0.3;
  }
}
</style>

