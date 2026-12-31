# Navigation plan

Status: built (commit `1095a8e`); all build steps in section 6 are done except the final `pnpm build` and `audit-ai-design-slop` pass, which will run on the whole page. Section list and anchors come from `home-page.md`. No Blog link until the blog exists. This file keeps the original reasoning; section 8 records what was built and where it differs from the plan.

## 1. Problems with the current nav (observed)

- Mobile (375px): five text links spread edge to edge, no name, no sense of place; it reads as a table header, not a site mark.
- No active state: nothing shows which section you are in.
- Desktop: a full-width opaque-ish bar competes with the hero instead of floating over it.
- Same markup at both widths; nothing is tuned for thumb reach.
- It is inline in the page, so `error.vue` and later pages would not get it.

If the owner sees other problems, add them here before building.

## 2. Inspira candidates (registry `unovue/inspira-ui`, `app/components/inspira/ui/`)

Costs checked from the source imports. No new packages: `motion-v` and `@inspira-ui/plugins` are already installed.

| Component | Imports | Use |
|---|---|---|
| `dock` (`Dock`, `DockIcon`, `DockSeparator`, plus `types.ts`, `injectionKeys.ts`) | `vue`, `@inspira-ui/plugins`, `motion-v` | Desktop: magnifying floating dock |
| `animated-tabs` | `motion-v`, `@inspira-ui/plugins` | Sliding active pill, reference for the indicator |
| `morphing-tabs` | `@inspira-ui/plugins` only | Lightest; reference for a morphing highlight |

Copy rules: `.claude/skills/inspira-ui/SKILL.md`, with one caveat: its token section still describes daisyUI and `nordDark`. Ignore that, use the Aurora tokens (`CLAUDE.md`). Non-component `.ts` files go to `app/utils/`, not `app/components/`.

## 3. Recommendation

One data list, two presentations, one scroll-spy. Both navs are fixed, float over the content and never push layout.

### Desktop (md and up): floating dock, top centre

- A pill (`rounded-full`, `bg-background/60`, `backdrop-blur`, `border-border`) centred at the top, with a small gap from the edge. Not full width.
- Left: wordmark "Hardeep Kumar" in `font-display`, links to `#horizon`.
- Centre/right: the five section links as text items. The active one gets a sliding highlight (the `animated-tabs` / `morphing-tabs` idea, driven by `motion-v` layout animation).
- Why not the Inspira dock as is: it is built for icons and hover magnification. Five text sections read better as labels; use the Dock only if the owner wants icons here, and then each icon needs a text tooltip. Opinion: the dock magnification is a gimmick on a calm, typographic page; take the sliding highlight, skip the magnification.
- Hide behaviour: stays visible; on scroll down past the hero it shrinks to the pill only (name collapses). Decide at build time, default is no hiding.

### Mobile (below md): bottom bar, thumb reach

- A fixed bottom pill, inset from the screen edges and the safe area, with five icon + short-label slots. Same sliding highlight under the active item.
- No hamburger. Five items fit; a menu would hide the whole site map behind a tap for no gain.
- No dock magnification on touch (no hover). Reuse `Dock`'s layout classes only if useful; otherwise plain markup.
- Top: a small wordmark pill in the corner only (no bar), level with the controls hub button and using the same blurred, bordered look, so it stays readable over content. It is hidden on the hero and fades in after it.
- Icons from `@remixicon/vue`: About `RiUserLine`, Built `RiCodeBoxLine`, Now `RiTimeLine`, Writing `RiQuillPenLine`, Find me `RiLinksLine` (confirm each exists before use).
- Add bottom padding to the footer so the bar never covers it.

## 4. Behaviour (both)

- Scroll-spy: one `IntersectionObserver` over the six section ids, or GSAP `ScrollTrigger` per section (already installed, shares the Lenis ticker). Prefer ScrollTrigger to avoid a second observer system. The active section sets one reactive `activeId`.
- Clicks: Lenis is created with `anchors: true`, so hash links already scroll smoothly. Do not add a second scroll call. If an offset is needed for the pill, use Lenis `anchors: { offset }` or `scroll-margin-top` on sections, not custom JS.
- The nav stays visible during the hero intro (`home-page.md` section 4).
- Colour: text `--sp-muted`, active `--sp-text` on a `--sp-raised` highlight. Orange stays reserved for links and the single CTA per section, so the nav does not use it.
- No Blog link until the blog exists; adding it is one list entry.

## 5. Structure

- `app/components/SiteNav.vue`: renders both variants from one `items` list (`id`, `label`, `icon`), using `md:` classes to switch. Named in `design-system-plan.md` section 8.
- `app/composables/useActiveSection.ts`: returns `activeId`. (`app/composables/` was removed in the clean-up; recreating it for this is fine.)
- `app/layouts/default.vue`: mounts `SiteNav` and the footer so the error page and later pages share them. `SiteFooter` is the second planned component.
- `app/components/Inspira/Dock/`: only if the dock is adopted. Skip otherwise.
- `index.vue`: delete the inline `<header>`; keep section ids unchanged.

## 6. Build steps

1. Create the layout and `SiteNav` with the static desktop pill and mobile bottom bar, no spy.
2. Add the scroll-spy and the sliding highlight.
3. Move the footer into the layout, add safe-area and bottom padding.
4. Check at 375px, 768px and 1280px (no overlap with the hero text, no clipping, bar not covering the last section).
5. `pnpm build`, then `audit-ai-design-slop` on the nav.

## 7. Decisions (resolved)

- Desktop: text pill with a sliding highlight. No dock magnification.
- Mobile: bottom bar, no hamburger.
- Wordmark on mobile: kept, but see section 8.
- Future pages: the nav stays one list. A Blog item (a route, `/blog`) will replace Writing, and the Writing section becomes a teaser linking to it. Section items use `/#id` and are highlighted by scroll position, page items use their route and are highlighted by URL. Detail pages are reached from lists, not from the nav.

## 8. As built

Files: `app/components/SiteNav.vue` (both variants), `app/components/NavTrack.vue` (link row with the sliding highlight), `app/composables/useActiveSection.ts` (scroll-spy), `app/layouts/default.vue` (nav and footer, so `app/error.vue` shares them; `error.vue` wraps itself in `<NuxtLayout>`).

Differences from the plan:

- No Inspira component. The highlight is a CSS-transitioned element positioned from measured item offsets; no new dependency.
- Mobile wordmark shows only after the hero, not on it, because the hero heading already carries the name. The mobile bar is compact and centred, not full width.
- Links are `/#id` and handled in `SiteNav.vue`: on `/`, `$lenis.scrollTo` (the hero id `horizon` scrolls to 0, because the hero is pinned for the fall-in and its own position moves with the scroll; the click handlers use `.stop` so Lenis' document-level anchor handler does not override them); on any other page, `navigateTo({ path: '/', hash })` and Nuxt's router jumps to the section. A custom scroll after `page:finish` was tried and the router overrode it.
- Scroll-spy uses ScrollTrigger and is rebuilt on every `page:finish`; ids missing from a page are skipped, so other pages have no active item. Every section starts at mid-screen, except that the last one's start is clamped to the max scroll, since it can never reach mid-screen before the page ends; where ranges touch, the lowest active section wins. (An earlier fixed `top 75%` start for the last section overlapped Writing and hid Find me.)
- The desktop wordmark cannot wrap (it broke onto two lines at 768px).
- Orange is not used in the nav.
- The theme toggle and hero settings button are not part of the nav. They live in the corner controls hub (`ControlsHub.vue`), described in `design-system-plan.md`, section 8.
