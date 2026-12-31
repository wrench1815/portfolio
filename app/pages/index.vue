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
// The sky below the hero (backdrop-quality-plan.md): the shader backdrop while the hero's shader is live
// (any setting but Off), the CSS backdrop wherever the hero poster shows, or when the backdrop itself gave up.
const backdropOff = ref(false)
const bgPoster = ref<{ $el: HTMLElement }>()
const showBgPoster = computed(() => !shaderLive.value || backdropOff.value)
const backdropLive = computed(() => shaderLive.value && quality.value !== 'off' && !backdropOff.value)
// HorizonHero switches between Low, Medium, High and Auto in place. It remounts (new key) only for Still,
// or when it was started on Low (a 256 particle grid) and the new tier needs the 512 one. Anything that
// remounts, and Off, brings the poster back until the shader is live again.
const heroKey = ref(0)
const smallGrid = ref(false)
watch(quality, (q, old) => {
  autoOff.value = false
  backdropOff.value = false
  const remount = q === 'still' || old === 'still' || (smallGrid.value && q !== 'low')
  if (remount) heroKey.value++
  if (remount || q === 'off') shaderLive.value = false
})

// Parallax for the CSS poster, like the shader's camera orbit: the mouse on desktop, the gyroscope
// (heroTilt, utils/hero-tilt.ts) on touch. Writes --px/--py in -1..1.
onMounted(() => {
  const el = posterEl.value
  if (!el) return
  // The hero poster and the CSS backdrop below it share the parallax.
  const els = [el, bgPoster.value?.$el].filter(Boolean) as HTMLElement[]
  const qx = gsap.quickTo(els, '--px', { duration: 1.4, ease: 'power3.out' })
  const qy = gsap.quickTo(els, '--py', { duration: 1.4, ease: 'power3.out' })
  // Any mouse or pen, whatever the device reports as its primary pointer (touch screens on laptops).
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    qx((e.clientX / window.innerWidth - 0.5) * 2)
    qy((e.clientY / window.innerHeight - 0.5) * 2)
  }
  window.addEventListener('pointermove', move, { passive: true })
  // Scroll drift of the CSS backdrop's star layers (BackdropPoster.vue): --sy is the scroll in px, written
  // only while that backdrop is showing.
  const bg = bgPoster.value?.$el
  const drift = () => {
    if (bg && showBgPoster.value) bg.style.setProperty('--sy', String(Math.round(scrollY)))
  }
  window.addEventListener('scroll', drift, { passive: true })
  watch(showBgPoster, drift)
  drift()
  onBeforeUnmount(() => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('scroll', drift)
  })
  // Phones and tablets only (touch is the primary input); touch-screen laptops keep the mouse.
  if (isTouch()) {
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
      // Runs while a poster is showing: the hero's (on screen, shader not live) or the CSS backdrop below.
      if (!heroTilt.on || document.hidden || !((visible && !shaderLive.value) || showBgPoster.value)) return
      const k = 1 - Math.exp(-dtMs * 0.004)
      const nx = cx + (heroTilt.x - cx) * k
      const ny = cy + (heroTilt.y - cy) * k
      if (Math.abs(nx - cx) + Math.abs(ny - cy) < 0.002) return
      cx = nx
      cy = ny
      for (const t of els) {
        t.style.setProperty('--px', cx.toFixed(3))
        t.style.setProperty('--py', cy.toFixed(3))
      }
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
// Scroll fall-in: only with a live, animating shader (not Still, Off or the poster).
const sectionEl = ref<HTMLElement>()
const textEl = ref<HTMLElement>()
const fallActive = computed(() => shaderLive.value && quality.value !== 'still' && quality.value !== 'off')
useHeroFall(sectionEl, textEl, posterEl, fallActive)
// Lenis' default anchor jump is too abrupt across the whole fall-in: take the long way down.
const { $lenis } = useNuxtApp()
const fallIn = () => $lenis.scrollTo('#about', { duration: 2.8, easing: (t: number) => 1 - Math.pow(1 - t, 3) })
const voidEl = ref<HTMLCanvasElement>()
useFallVoid(voidEl, () => document.getElementById('about'), fallActive)
const mainEl = ref<HTMLElement>()
useReveals(mainEl)
// Touch devices (phones and tablets, isTouch) have no hover: the Built row nearest the middle of the screen
// gets .is-active, which shows the same beam, wash and open description as hover (tailwind.css, .beam-row).
onMounted(() => {
  if (!isTouch()) return
  const rows = mainEl.value?.querySelectorAll<HTMLElement>('.beam-row') ?? []
  // A thin band across the middle of the viewport: a row is active while it crosses it.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('is-active', e.isIntersecting)),
    { rootMargin: '-48% 0px -48% 0px' },
  )
  rows.forEach((r) => io.observe(r))
  onBeforeUnmount(() => io.disconnect())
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


// Draft entries: replace with the real ones. Newest first.
const now = [
  { date: 'January 2027', text: 'Reworking the sections of this site below the hero.' },
  { date: 'December 2026', text: 'Building this site: the black hole, the sky and the fall in.' },
  { date: 'Ongoing', text: 'Running local LLMs to see what they do.' },
]
// Placeholder posts, no links yet.
const posts = [
  { date: 'Coming soon', title: 'Why the black hole came first', text: 'How this site went from one shader to a whole page.' },
  { date: 'Coming soon', title: 'Notes on running LLMs locally', text: 'What works, what does not, and what nobody can explain.' },
  { date: 'Coming soon', title: 'Making a Stable Diffusion model', text: 'From a pile of images to something on Civitai.' },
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
    <SpaceBackdrop v-if="backdropLive && quality !== 'still'" :quality="quality as 'auto' | 'low' | 'medium' | 'high'" @off="backdropOff = true" />
    <StillBackdrop v-if="backdropLive && quality === 'still'" @off="backdropOff = true" />
    <BackdropPoster ref="bgPoster" :hidden="!showBgPoster" />
    <!-- Dark plate under every backdrop. The backdrops fade out during the fall, and the page behind them is pale in light mode. -->
    <div class="dark-plate space pointer-events-none fixed inset-0 -z-[11]" data-mode="dark" aria-hidden="true" />
    <!-- The fall between the hero and About (useFallVoid): sits behind the content, shown only in its range. -->
    <canvas v-if="fallActive" ref="voidEl" class="pointer-events-none fixed inset-0 -z-[5] hidden size-full" aria-hidden="true" />
    <!-- Home content stays pale-on-dark in both modes: .space + data-mode="dark" re-declares the dark tokens, like the hero. -->
    <main ref="mainEl" class="space !bg-transparent" data-mode="dark">
      <DepthRail />
      <!-- 1. Horizon -->
      <!-- The hero stays a dark window into space in both modes: .space + data-mode="dark" re-declares the dark tokens here. -->
      <section id="horizon" ref="sectionEl" class="space relative flex min-h-svh items-end overflow-hidden !bg-transparent px-[6vw] pb-[12svh] pt-32" data-mode="dark">
        <!--
          Mount point for the ogl canvas (landing-page.md). The CSS gradient is the still frame for
          load time and when WebGL2 is missing or the context is lost.
        -->
        <div
          ref="posterEl"
          data-hero-canvas
          class="hero-fallback hero-through absolute inset-0"
          :class="{ 'poster-hidden': shaderLive, 'hero-fade': quality === 'still' }"
        >
          <div class="poster-stars poster-stars-far" aria-hidden="true" />
          <div class="poster-stars poster-stars-near" aria-hidden="true" />
          <PosterRings />
          <HorizonHero
            v-if="ready && quality !== 'off' && !autoOff"
            :key="heroKey"
            :quality="quality === 'still' ? 'auto' : quality"
            :still="quality === 'still'"
            :hold="!entered"
            @vue:mounted="smallGrid = quality === 'low'"
            @ready="heroReady = true"
            @off="((autoOff = true), (shaderLive = false))"
            @live="shaderLive = $event"
          />
        </div>
        <div ref="textEl" class="relative">
        <div
          class="max-w-5xl transition-[opacity,filter] duration-700"
          :class="settings.hideText ? 'pointer-events-none opacity-0 blur-md' : ''"
        >
          <HeroName class="block font-display text-[clamp(2.75rem,10vw,9rem)] font-extrabold leading-[0.95] tracking-tight" />
          <p class="mt-8 max-w-xl text-lg text-muted-foreground sm:text-xl" :aria-label="tagline.join(' ')">
            <span v-for="(w, i) in tagline" :key="i" data-pull aria-hidden="true" class="inline-block whitespace-pre">{{ w + ' ' }}</span>
          </p>
          <a
            href="#about"
            data-pull
            @click.prevent.stop="fallIn"
            class="mt-10 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-accent-foreground transition-colors hover:bg-[var(--sp-accent-hover)]"
          >
            Fall in
            <RiArrowDownLine class="size-5 animate-bob" />
          </a>
        </div>
        </div>
      </section>

      <!-- 2. About -->
      <section id="about" class="halo px-[6vw] py-32">
        <div class="sect-rule mx-auto max-w-5xl">
          <SectionArc />
          <h2 data-reveal class="text-sm uppercase tracking-[0.14em] text-muted-foreground">01 · About</h2>
          <!-- Scroll fill (useReveals, data-reveal="fill"): words light up as you read down. -->
          <p data-reveal="fill" class="mt-8 max-w-4xl text-2xl font-medium leading-snug sm:text-3xl md:text-4xl">
            Hardeep Kumar. I write software: websites, games, and AI things that run on my own machine. Django and
            Python first, then Vue and Nuxt. A game on itch.io. Local LLMs and Stable Diffusion when I'm curious what
            they'll do. Based in Jammu.
          </p>
          <!-- Owner's AI-generated image, source: https://civitai.com/images/25126355 -->
          <NuxtImg
            src="/avatar.webp"
            alt="An image I generated with Stable Diffusion"
            data-reveal
            width="176"
            height="257"
            class="mt-12 h-auto w-28 rounded-lg border border-border md:w-32"
          />
        </div>
      </section>

      <!-- 3. Things I've built -->
      <section id="built" class="halo px-[6vw] py-32">
        <div class="sect-rule mx-auto max-w-5xl">
          <SectionArc />
          <h2 data-reveal class="text-sm uppercase tracking-[0.14em] text-muted-foreground">02 · Things I've built</h2>
          <ul class="mt-10 border-t border-border">
            <li v-for="(item, i) in built" :key="item.title" data-reveal>
              <component
                :is="item.href ? 'a' : 'div'"
                :href="item.href"
                :target="item.href ? '_blank' : undefined"
                :rel="item.href ? 'noopener' : undefined"
                class="group grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-6 gap-y-3 border-b border-border px-4 py-7 md:grid-cols-[2.5rem_minmax(0,1fr)_9rem]"
                :class="item.href ? 'beam-row' : ''"
              >
                <span class="text-sm tabular-nums text-muted-foreground transition-colors group-hover:text-[var(--sp-main)] group-[.is-active]:text-[var(--sp-main)]">{{ String(i + 1).padStart(2, '0') }}</span>
                <div>
                  <h3 class="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{{ item.title }}</h3>
                  <!-- Desktop: the description opens on hover or focus (or when active on touch tablets). Phones keep it open. -->
                  <div class="md:grid md:grid-rows-[0fr] md:transition-[grid-template-rows] md:duration-500 md:group-hover:grid-rows-[1fr] md:group-focus-visible:grid-rows-[1fr] md:group-[.is-active]:grid-rows-[1fr]">
                    <div class="md:overflow-hidden md:opacity-0 md:transition-opacity md:duration-500 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 md:group-[.is-active]:opacity-100">
                      <p class="mt-3 max-w-xl leading-relaxed">{{ item.text }}</p>
                      <p v-if="item.stack" class="mt-3 text-sm text-muted-foreground">{{ item.stack }}</p>
                    </div>
                  </div>
                </div>
                <span
                  v-if="item.href"
                  class="col-start-2 inline-flex items-start gap-1 text-sm font-semibold text-[var(--sp-accent)] md:col-start-3 md:justify-end"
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
      <section id="now" class="halo px-[6vw] pb-8 pt-16">
        <div class="sect-rule mx-auto max-w-5xl">
          <SectionArc />
          <h2 data-reveal class="text-sm uppercase tracking-[0.14em] text-muted-foreground">03 · Now</h2>
          <!-- A short log, newest first: thin line, one dot per entry (the newest glows orange). -->
          <ol data-reveal class="relative mt-10 max-w-2xl border-l border-border pl-8">
            <li v-for="(n, i) in now" :key="n.date" class="relative pb-9 last:pb-0">
              <span
                class="absolute -left-[2.35rem] top-2 size-2.5 rounded-full"
                :class="i === 0
                  ? 'bg-[var(--sp-accent)] shadow-[0_0_14px_var(--sp-accent)]'
                  : 'bg-[var(--sp-main)] opacity-70'"
              />
              <p class="text-sm text-muted-foreground">{{ n.date }}</p>
              <p class="mt-1 text-lg md:text-xl">{{ n.text }}</p>
            </li>
          </ol>
        </div>
      </section>

      <!-- 5. Writing -->
      <section id="writing" class="halo px-[6vw] py-16">
        <div class="sect-rule mx-auto max-w-5xl">
          <SectionArc />
          <h2 data-reveal class="text-sm uppercase tracking-[0.14em] text-muted-foreground">04 · Writing</h2>
          <!-- Placeholder posts (owner's call): the blog does not exist yet. Replace with the latest posts from it. -->
          <ul data-reveal class="mt-10 border-t border-border">
            <li
              v-for="post in posts"
              :key="post.title"
              class="grid items-baseline gap-x-10 gap-y-1 border-b border-border px-4 py-6 md:grid-cols-[9rem_minmax(0,1fr)_auto]"
            >
              <p class="text-sm text-muted-foreground">{{ post.date }}</p>
              <div>
                <h3 class="font-display text-xl font-semibold tracking-tight md:text-2xl">{{ post.title }}</h3>
                <p class="mt-2 max-w-xl text-muted-foreground">{{ post.text }}</p>
              </div>
              <span class="mt-2 w-fit rounded-full border border-border px-3 py-1 text-xs text-muted-foreground md:mt-0">Soon</span>
            </li>
          </ul>
        </div>
      </section>

      <!-- 6. Find me -->
      <section id="find-me" class="halo px-[6vw] py-32">
        <div class="sect-rule mx-auto max-w-5xl">
          <SectionArc />
          <h2 data-reveal class="text-sm uppercase tracking-[0.14em] text-muted-foreground">05 · Find me</h2>

          <!--
            The links orbit the avatar. A light streak runs from each icon to the centre along a curved path
            that has no line of its own, so the line only exists while the light passes. Hovering an icon pauses the ring, holds its beam on and shows its name.
          -->
          <div data-reveal class="group/orbit relative mx-auto mt-16 grid size-[min(78vw,24rem)] place-items-center">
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
                    <!-- Upright label under its icon: on hover, and always on phones (no hover there). -->
                    <span class="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-xs text-[var(--sp-accent)] opacity-0 transition-opacity duration-200 group-hover/item:opacity-100 max-md:opacity-100 md:mt-3">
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
/* Still has no fall-in to fade the hero out and an opaque shader frame, so its bottom edge would meet the sky
   below as a hard line. Fade it into the backdrop (fixed behind the page) instead. Only Still: the live tiers
   have the fall-in, and Off and the poster are see-through (.hero-through). */
.hero-fade {
  -webkit-mask-image: linear-gradient(to bottom, #000 60%, transparent);
  mask-image: linear-gradient(to bottom, #000 60%, transparent);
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

<style>
/* The poster is see-through, so the CSS backdrop behind the page (BackdropPoster.vue) supplies the
   base colour and the stars, one star field for the whole page with its scroll drift. The hero keeps its own
   haze around the hole. The backdrop and the hero look the same in both modes. */
/* Outranks the scoped .hero-fallback background. */
:root .hero-fallback.hero-through {
  background:
    radial-gradient(ellipse 22% 9% at 18% 78%, rgb(0 194 168 / 0.2), transparent 70%),
    radial-gradient(ellipse 26% 10% at 38% 62%, rgb(242 0 204 / 0.11), transparent 70%),
    radial-gradient(ellipse 30% 11% at 56% 46%, rgb(0 194 168 / 0.22), transparent 70%),
    radial-gradient(ellipse 24% 9% at 76% 30%, rgb(242 139 0 / 0.1), transparent 70%),
    radial-gradient(ellipse 26% 10% at 92% 16%, rgb(0 194 168 / 0.18), transparent 70%);
}
:root .hero-through > .poster-stars {
  display: none;
}
</style>
