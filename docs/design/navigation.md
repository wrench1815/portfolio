# Navigation plan

Status: plan only, nothing built. Replaces the inline `<header>` in `app/pages/index.vue` (a full-width bar with five text links; hidden name on mobile). Section list and anchors come from `home-page.md`. No Blog link until the blog exists.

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
- Top: a small wordmark in the corner only (no bar), so the hero stays clean. It fades out after the hero.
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

## 7. Open decisions for the owner

- Desktop: text pill with sliding highlight (recommended) or the icon dock with magnification?
- Mobile: bottom bar (recommended) or top bar with a menu button?
- Should the wordmark stay on mobile at all?
