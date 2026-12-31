# Design system plan: portfolio rebuild

Status: shell and hero are built (merged); the home sections below the hero were reworked on `feat/home-design` (PR 35, see `home-page.md`). Tokens, fonts, nav, layout, footer, the black hole hero and the home page sections exist (see section 10 for what is done). The light/dark mode switch is built (section 3). Scroll fall-in and the home section reveals are built (see `landing-page.md` section 7 and `home-page.md` section 5). Still to build: page transitions (deferred until there is a second page), the `/about`, `/experience` and `/project` pages, the Open Graph image, and the final quality pass.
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

Decided and done. Aurora tokens are plain CSS variables mapped onto the shadcn-style names Inspira reads (`background`, `foreground`, `card`, `muted`, `border`, `primary`, `accent`) in `tailwind.css`. The `dark:` variant is tied to `data-mode="dark"`. Tokens in `space-theme.css` now apply at `:root` (and `.space`); the light override is `:root[data-mode='light']`. The switch is `ThemeToggle`, one of the two buttons in the corner controls hub (see below). It sets `data-mode` on `<html>` and saves it to `localStorage` (`theme-mode`). An inline head script in `nuxt.config.ts` restores the saved mode before first paint; dark is the default and the OS setting is ignored. The hero section carries `.space data-mode="dark"` so it stays dark in both modes.

Home content (under the nav) stays pale-on-dark in both modes, because the sky and hero are dark in both: only the nav, corner controls and toggle change with the mode. See `light-mode-home-plan.md`.

Three ways to animate the switch, chosen in the hero settings panel ("Theme animation", saved in `hero-settings` as `themeAnim`):

- **Hyperspace jump** (default, `app/utils/toggle-theme.ts`, shader `app/shaders/warp-jump.ts`): an `ogl` star tunnel on a transparent overlay canvas. Stars streak into the toggle, a flash covers the swap, then they fly back out. `warmThemeWipe()` compiles the shader on idle, only while jump is the saved choice.
- **Ring wipe** (`app/utils/toggle-theme-classic.ts`, styles under the "CLASSIC" comment in `tailwind.css`): the older View Transitions wipe with a squiggly glowing edge. Browsers without View Transitions switch instantly.
- **Instant**: no animation.

Touch devices (`isTouch()`, `(pointer: coarse)`) start on Instant when no choice is saved, because the animations can lag there, but the settings accordion is shown and they can opt in. The animated paths share a slow-device bail-out: after 3 skipped frames the median of the next 7 is taken, and above 40 ms it cuts to the final state and stores `theme-wipe-slow` in `localStorage`, so every later toggle on that browser is instant. Picking Jump or Ring wipe in the settings clears that flag to retry. Rejected on the way (do not retry): a CSS accretion ring (flashed), an `ogl` black-hole cover (looked bad), view-transition page suck-ins, and a `backdrop-filter: url()` live-page bend (Chromium ignores SVG filters on view-transition layers; the live version bands at 8 bits).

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

Built so far, in `app/components/`: `HorizonHero`, `HeroName`, `HeroPull`, `PosterRings` and `HeroSettings` (hero), `HomeLoader` (tap-to-enter gate), `SiteNav` and `NavTrack` (nav), `ControlsHub` and `ThemeToggle` (corner controls); the footer is in `app/layouts/default.vue`.

Corner controls hub: `ControlsHub` is the one always-visible round button at the top right. It opens a column below it holding `ThemeToggle` and, on the home page, the hero settings button, and collapses it again (state in `useControlsHub()`). A press outside any `data-hub` element, or Escape, collapses it, and collapsed buttons are `inert`. The settings panel opens to the left of its button so it fits narrow screens. Look: the hub's icon is the accent orange when closed and the button fills solid orange (`bg-accent`) when open; the theme and settings buttons stay muted, because orange on them did not work on the light theme. The theme and settings icons are Remix Fill variants (`RiSunFill`, `RiMoonFill`, `RiEqualizerFill`). No Inspira or nxui component is in use; add them one at a time as a section needs them (`inspira-ui` skill, which also covers nxui; its daisyUI notes are stale: use the Aurora tokens).
Still to write: `TimelineItem` if `/experience` is built. The planned `SectionPanel`, `ProjectRow` and `SiteFooter` were not needed so far: sections and rows are plain markup in `index.vue`.

## 9. Performance and fallbacks

- Done: quality tiers (Low, Medium, High) with an Auto frame-time probe that only steps down, plus Still and Off, chosen in the hero settings popover.
- Done: static fallback (CSS and inline SVG poster, no raster) for no WebGL, context loss or very weak GPUs; it is also the Off setting.
- Done: rendering pauses when the tab is hidden or the hero is off-screen.
- Done: the theme switch defaults to Instant on touch and skips its animation on machines that proved slow (section 3).
- Done: the loader waits for fonts, `window.load`, the saved hero settings and the hero's first frame (see `home-page.md`).
- Not needed so far: lazy-hydrating below-the-fold Inspira components (none are used).

## 10. Build order (bare bones, one section at a time, checked in the browser pane each time)

1. Done: `space-theme.css` tokens (applied at `:root`), `tailwind.css` mapping (daisyUI removed), fonts self-hosted via `@nuxt/fonts` (families and weights in `nuxt.config.ts`), and the light/dark switch with its hyperspace-jump animation.
2. Done except page transitions: nav, footer and the shared layout (`error.vue` uses it). Page transitions are deferred on purpose: the site has one real page, so a transition would be dead code. Add one with the second page.
3. Done: black hole and sky per `landing-page.md`, with the settings popover, poster fallback, tilt and the scroll fall-in.
4. Done: all six home sections with the decided copy, the Find me orbit and the scroll reveals (`app/composables/useReveals.ts`). The page backdrop below the hero follows the Space quality setting (tiers, Auto, Still as tiled images, Off); see `backdrop-quality-plan.md`.
5. Not started: `/about`, `/experience`, `/project`.
6. Partly done: performance tiers, fallbacks and the home title and description are in. `pnpm build` passed and the mobile views (375 px) were checked in Off, Still and Auto before the layout rework; both need repeating, and `audit-ai-design-slop` was re-run on the reworked page (findings in `home-page.md`, section 6b). The earlier finding that Writing was empty is superseded: the owner chose placeholder rows. Still to do: Open Graph image, size checks.
7. Clean-up: remove unused Inspira components and unused dependencies (`@inspira-ui/plugins` if no Inspira component is used). Survey (grep over `app/` and `nuxt.config.ts` only, not a dependency-graph check): `zod` and `motion-v` have no references and look removable (check `pnpm why` first); `better-sqlite3` and `@takumi-rs/core` have none either but are probably needed by `@nuxt/content` and the Open Graph renderer, so keep them. `@nuxt/content` is still enabled and indexes the inert `content/` backup on every dev start (not timed); removing it is a decision tied to the blog, so leave it until that is settled.

Deferred: blog pages, project images, extra effects.

## 11. Decisions

- daisyUI: dropped.
- Themes: dark and light both ship at launch. The hero stays a dark "window into space" in both modes; the surrounding UI switches. Recommended because the shader has no light variant.
- Project imagery: none; rows are text-only.
- Blog: later.
