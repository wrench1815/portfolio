# Design system plan: portfolio rebuild

Status: shell and hero are built on `chore/clean-ui`. Tokens, fonts, nav, layout, footer, the black hole hero and the home page sections exist (see section 10 for what is done). The light/dark mode switch is built (section 3). Still to build: page transitions, scroll fall-in and section reveals, the `/about`, `/experience` and `/project` pages, the Open Graph image, and the final quality pass.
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
| SEO stack: `@nuxtjs/seo`, `nuxt-ai-ready`, `@nuxt/image`, `@nuxt/scripts`, site config (`hardeepkumar.in`) | Unchanged. Each new page sets title/description. |
| `server/plugins` (extend-html, favicon) and `public/favicon` | Unchanged. |
| Lenis + GSAP plugin `app/plugins/lenis-gsap.client.ts` | The only smooth-scroll engine. Never add a second. |
| Plugins in `app/plugins/`: `001.title.ts` (title template), `lenis-gsap.client.ts` | Kept. |
| Inspira base packages (`motion-v`, `@vueuse/core`, `tw-animate-css`, `@inspira-ui/plugins`), `ogl`, `@remixicon/vue` (icons) | Installed. |
| `app/error.vue` | Rewritten as a basic status code, message and home button. Still unstyled. |
| `app/assets/css/space-theme.css` (Aurora tokens), `tailwind.css` (rewritten: fonts, Inspira token mapping, no daisyUI) | New base. |

Removed (done): old UI components and pages (also preserved on `checkpoint/old-ui`), nord/daisyUI themes and the `daisyui` and `typed.js` packages, all of `app/utils/` and the copied Inspira components (the old `app/composables/`, `app/layouts/` and `app/components/` were removed too; the new nav, layout and `useActiveSection` composable live there now), `types/`, `server/plugins/extend-html.ts`, `app/assets/image/`, all demo pages, the custom cursor and page decrypt.

Rule: this is a complete rewrite. Nothing from the old site is reused or restored. The `content/` folder (blog, project, experience) is kept only as an inert old backup: do not base any decision on its structure, schemas, counts or URLs. `content.config.ts` was removed with the old schemas; write new collections only when the new site needs them. The code highlight theme in `nuxt.config.ts` is still `nord`; revisit when content rendering is built.

## 3. Decision: daisyUI is dropped

Decided and done. Aurora tokens are plain CSS variables mapped onto the shadcn-style names Inspira reads (`background`, `foreground`, `card`, `muted`, `border`, `primary`, `accent`) in `tailwind.css`. The `dark:` variant is tied to `data-mode="dark"`. Tokens in `space-theme.css` now apply at `:root` (and `.space`); the light override is `:root[data-mode='light']`. The switch is `ThemeToggle` (top-right corner, left of the hero settings button) calling `app/utils/toggle-theme.ts`: it sets `data-mode` on `<html>`, saves it to `localStorage` (`theme-mode`), and plays an event-horizon wipe through the View Transitions API (light spreads out of the toggle, dark collapses back into it, with a teal to orange photon ring on the edge; styles at the end of `tailwind.css`). An inline head script in `nuxt.config.ts` restores the saved mode before first paint; dark is the default and the OS setting is ignored. Browsers without View Transitions switch instantly. The hero section carries `.space data-mode="dark"` so it stays dark in both modes.

## 4. Page list (bare bones first)

| Route | Purpose | Source | Phase |
|---|---|---|---|
| `/` | Horizon hero, intro, selected work, contact (see `landing-page.md`) | TBD | 1 |
| `/about` | Story, skills, stack | static | 1 |
| `/experience` | Timeline | TBD | 1 |
| `/project` | Project index, text-only rows (no images) | TBD | 1 |
| error page | 404 and runtime errors | `app/error.vue` (basic version done, needs styling) | 1 |
| Blog | Not planned yet. URL structure to be decided fresh | TBD | Later |

Where page content comes from (static data, Nuxt Content, other) is undecided and is not to be inferred from the old `content/` backup. The blog is deferred and is not constrained by old URLs.

## 5. Tokens

- Colours: Aurora, see `palette.md`, in `app/assets/css/space-theme.css`. Both dark and light ship at launch; dark is the default, light via `data-mode="light"`.
- Radius: one small value for controls, large for cards; pills only for tags and buttons.
- Spacing: Tailwind default scale; sections are `min-h-screen` panels with `6vw` side padding.
- Shadow/glow: coloured glows from `--sp-main` / `--sp-tertiary` at 40 to 55% mixed with transparent; no grey drop shadows.

## 6. Typography

The current site font is Rubik (plus Fira Code), loaded from Google Fonts in `tailwind.css`. Rubik is soft and rounded; it reads friendly and utilitarian and fights a cinematic space theme.

Recommended:
- Display: Unbounded, weights 700 to 900. Wide and geometric, it holds its own against the black hole. Headings only, never body.
- Body: Hanken Grotesk, weights 400 to 700 (replaces Inter Tight, a default pick).
- Code: Fira Code, code blocks only (no mono for small labels or metadata).

Decided: Unbounded + Hanken Grotesk + Fira Code. Unbounded at 600 to 700 for headings, 800 for the hero name only. Avoid Space Grotesk (cliché for space themes). Rubik is dropped.
Fonts are self-hosted with `@nuxt/fonts` (done), replacing the Google Fonts `@import`. Families and weights are declared in `nuxt.config.ts`.

## 7. Motion stack

- Smooth scroll: Lenis through the existing plugin, GSAP ticker as the single clock.
- Scroll animation: GSAP + ScrollTrigger (blur-in reveals, fall-in progress).
- Hero: one fullscreen fragment shader with `ogl` in `HorizonHero.vue` (shaders in `app/shaders/`), on GSAP's ticker, with quality tiers (see `landing-page.md`).
- UI effects: Inspira components (see section 8), `motion-v` where needed.
- Letters pulled toward the cursor: GSAP ticker, not a second RAF loop.
- Rules: all client-only inside `onMounted` or `.client.ts`; clean up on route change; no second scroll engine.

## 8. Components

Built so far, in `app/components/`: `HorizonHero`, `HeroName`, `HeroPull`, `PosterRings` and `HeroSettings` (hero), `SiteNav` and `NavTrack` (nav); the footer is in `app/layouts/default.vue`. No Inspira or nxui component is in use; add them one at a time as a section needs them (`inspira-ui` skill, which also covers nxui; its daisyUI notes are stale: use the Aurora tokens).
Still to write: `TimelineItem` if `/experience` is built. The planned `SectionPanel`, `ProjectRow` and `SiteFooter` were not needed so far: sections and rows are plain markup in `index.vue`.

## 9. Performance and fallbacks

- Done: quality tiers (Low, Medium, High) with an Auto frame-time probe that only steps down, plus Still and Off, chosen in the hero settings popover.
- Done: static fallback (CSS and inline SVG poster, no raster) for no WebGL, context loss or very weak GPUs; it is also the Off setting.
- Done: rendering pauses when the tab is hidden or the hero is off-screen.
- Not needed so far: lazy-hydrating below-the-fold Inspira components (none are used).

## 10. Build order (bare bones, one section at a time, checked in the browser pane each time)

1. Done: `space-theme.css` tokens (applied at `:root`), `tailwind.css` mapping (daisyUI removed), fonts self-hosted via `@nuxt/fonts` (families and weights in `nuxt.config.ts`), and the light/dark switch with its wipe.
2. Done except page transitions: nav, footer and the shared layout (`error.vue` uses it).
3. Done except scroll fall-in: black hole and sky per `landing-page.md`, with the settings popover, poster fallback and tilt.
4. Done (shell): all six home sections with the decided copy and the Find me orbit. Reveals are not built (see `home-page.md`).
5. Not started: `/about`, `/experience`, `/project`.
6. Partly done: performance tiers, fallbacks and the home title and description are in. Still to do: Open Graph image, `pnpm build`, size checks, `audit-ai-design-slop` on the full page.
7. Clean-up: remove unused Inspira components and unused dependencies (`@inspira-ui/plugins` if no Inspira component is used).

Deferred: blog pages, project images, extra effects.

## 11. Decisions

- daisyUI: dropped.
- Themes: dark and light both ship at launch. The hero stays a dark "window into space" in both modes; the surrounding UI switches. Recommended because the shader has no light variant.
- Project imagery: none; rows are text-only.
- Blog: later.
