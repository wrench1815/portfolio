# Design system plan: portfolio rebuild

Status: decisions recorded, scope is bare bones for now. Nothing here is built yet beyond the demo pages in `app/pages/demo/`.
Landing page (hero and sky) has its own spec: `landing-page.md`.
Colour values and their logic: see `palette.md`.

## 1. Direction

Event Horizon: a space themed developer portfolio. A real light-bending black hole is the hero, the camera orbits with the cursor and falls in on scroll, and the rest of the page is calm and typographic so the hero stays the one memorable moment.

Art-direction note (format from `.claude/skills/build-awwwards-quality-sites`):

- Visual thesis: the page is a place you fall into, not a document you read.
- Hero focal asset: raymarched black hole shader (disk, photon ring, lensed stars and nebula).
- Type hierarchy: wide extended display for headings, neutral grotesque for body.
- Colour system: Aurora (teal main, orange accent, magenta tertiary on a deep teal void).
- Section sequence: horizon (hero) > about > work > palette/stack > contact.
- Motion narrative: orbit on pointer, fall-in on scroll, blur-in reveals, one orchestrated intro.
- Smooth-scroll engine: Lenis, driven by GSAP's ticker (already installed).
- Three.js decision: no. `ogl` and a single fullscreen fragment shader is enough.
- Asset provenance: no raster assets; shaders and CSS only. Project images to be supplied later.

Accessibility is explicitly out of scope per the owner. Reduced motion is not handled.

## 2. What to keep

| Keep | Notes |
|---|---|
| Nuxt Content collections: `blog` (themes/topics/posts), `project` (14 JSON files), `experience` (2 JSON files) | Schemas stay as is. Rendering moves to new components. |
| SEO stack: `@nuxtjs/seo`, `nuxt-ai-ready`, `@nuxt/image`, `@nuxt/scripts`, site config (`hardeepkumar.in`) | Unchanged. Each new page sets title/description (the demo pages warn about missing descriptions). |
| `server/plugins` (extend-html, favicon) and `public/favicon` | Unchanged. |
| Lenis + GSAP plugin `app/plugins/lenis-gsap.client.ts` | The only smooth-scroll engine. Never add a second. |
| Content utils: `post-toc`, `rehype-wrap-tables` | Needed for blog rendering. Content tone utils to be reviewed. |
| Inspira base packages (`motion-v`, `@vueuse/core`, `tw-animate-css`, `@inspira-ui/plugins`), `ogl` | Already installed. |

Drop or replace: all old UI components and pages (already removed on `chore/clean-ui`; preserved on `checkpoint/old-ui`), the nord daisyUI themes, the custom cursor and page decrypt (already removed).

## 3. Decision: daisyUI is dropped

Decided. Aurora tokens become plain CSS variables mapped onto the shadcn-style names Inspira reads (`background`, `foreground`, `card`, `muted`, `border`, `primary`, `accent`). The `dark:` variant is tied to `data-mode="dark"`. Work: remove `@plugin 'daisyui'`, the nord theme wiring and the `useTheme` / theme-switch code; add a mode switch that sets `data-mode` on the root.

## 4. Page list (bare bones first)

| Route | Purpose | Source | Phase |
|---|---|---|---|
| `/` | Horizon hero, intro, selected work, contact (see `landing-page.md`) | `project`, `experience` | 1 |
| `/about` | Story, skills, stack | static | 1 |
| `/experience` | Timeline | `experience` collection | 1 |
| `/project` | Project index, text-only rows (no images) | `project` collection | 1 |
| error page | 404 and runtime errors | `app/error.vue` (kept) | 1 |
| Blog: `/[themeslug]`, `/[themeslug]/[topicslug]`, `/[themeslug]/[topicslug]/[postslug]`, `/themes` | Existing blog hierarchy and URLs | `blog` collection | Later |

The blog content and collection stay untouched; its pages are rebuilt later and existing URLs must keep working for SEO. In the blog, "themes" means topic groups, not colour themes; avoid the clash in code.

## 5. Tokens

- Colours: Aurora, see `palette.md`, in `app/assets/css/space-theme.css`. Both dark and light ship at launch; dark is the default, light via `data-mode="light"`.
- Radius: one small value for controls, large for cards; pills only for tags and buttons.
- Spacing: Tailwind default scale; sections are `min-h-screen` panels with `6vw` side padding.
- Shadow/glow: coloured glows from `--sp-main` / `--sp-tertiary` at 40 to 55% mixed with transparent; no grey drop shadows.

## 6. Typography

The current site font is Rubik (plus Fira Code), loaded from Google Fonts in `tailwind.css`. Rubik is soft and rounded; it reads friendly and utilitarian and fights a cinematic space theme.

Recommended:
- Display: Unbounded, weights 700 to 900. Wide and geometric, it holds its own against the black hole. Headings only, never body.
- Body: Inter Tight, weights 400 to 600.
- Code and small data: keep Fira Code (already in use for code blocks).

Alternatives if Unbounded feels too loud: Syne, Sora. Avoid Space Grotesk (cliché for space themes). Rubik can stay for nothing; drop it.
Self-host the fonts (via `@nuxt/fonts` or local files) instead of the Google Fonts `@import`, to avoid layout shift on load.

## 7. Motion stack

- Smooth scroll: Lenis through the existing plugin, GSAP ticker as the single clock.
- Scroll animation: GSAP + ScrollTrigger (blur-in reveals, fall-in progress).
- Hero: one fullscreen fragment shader through `mountShader` (`app/utils/shader.ts`), on GSAP's ticker, DPR capped at 1.25 to 1.5.
- UI effects: Inspira components (see section 8), `motion-v` where needed.
- Letters pulled toward the cursor: GSAP ticker, not a second RAF loop.
- Rules: all client-only inside `onMounted` or `.client.ts`; clean up on route change; no second scroll engine.

## 8. Components

Already copied under `app/components/Inspira/`: Meteors, BorderBeam, CardSpotlight, ShimmerButton, FlipWords, SparklesText, TextGenerateEffect, NumberTicker, Marquee, Orbit. Keep only what a section actually uses; delete the rest during build.
New, written for this site: `HorizonHero` (shader plus overlay), `SectionPanel`, `ProjectRow`, `TimelineItem`, `SiteNav`, `SiteFooter`.

## 9. Performance and fallbacks

- The shader runs about 150 ray steps per pixel. Add a quality setting (DPR and step count) chosen by a quick GPU check.
- Static fallback image (poster of the black hole) for no WebGL, context loss or very weak GPUs.
- Pause rendering when the tab is hidden or the hero is off-screen.
- Lazy-hydrate below-the-fold Inspira components.

## 10. Build order (bare bones, one section at a time, checked in the browser pane each time)

1. Tokens: `space-theme.css`, `tailwind.css` mapping (daisyUI removed), fonts, dark/light mode switch.
2. Layout shell: nav, footer, page transitions.
3. Hero: black hole and sky per `landing-page.md`.
4. Home sections: about teaser, selected work (text-only), contact.
5. `/about`, `/experience`, `/project`.
6. Quality pass: performance tiers, fallbacks, SEO meta, `pnpm build`.
7. Clean-up: remove `app/pages/demo/` and unused Inspira components.

Deferred: blog pages, project images, extra effects.

## 11. Decisions

- daisyUI: dropped.
- Themes: dark and light both ship at launch. The hero stays a dark "window into space" in both modes; the surrounding UI switches. Recommended because the shader has no light variant.
- Project imagery: none; rows are text-only.
- Blog: later.
