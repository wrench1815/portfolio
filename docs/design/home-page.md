# Home page plan

Status: shell built (commit `1095a8e`): all six sections, nav, footer, copy as decided. Hero built, with its settings popover (see `landing-page.md`). The light/dark switch is built (see `design-system-plan.md`, section 3). The scroll fall-in and the section reveals are built (section 5). Not built yet: Open Graph image, page transitions and the other pages. The section layouts below the hero were reworked on `feat/home-design` (PR 35): waypoint labels, a scroll-filled About, large-title Built rows with a beam and wash hover, a Now log, placeholder Writing rows, a depth rail and a lit footer (sections 4 and 5). The hero is specified separately in `landing-page.md`; this file covers the whole page around it. Direction and tokens come from `design-system-plan.md` and `palette.md`.

Skills applied: `build-awwwards-quality-sites` (direction, motion, assets), `no-ai-design-slop` (section and content gates), `cinematic-gsap-lenis-motion-system` (scroll choreography), `inspira-ui` (only where a section needs an effect). Run `audit-ai-design-slop` on the finished page.

## 1. Purpose

A personal site about Hardeep. No hiring or sales goal. It introduces who he is, shows a few things he has built, and leaves room for a blog later. It should read as one person's site, not a template.

## 2. Art direction

- Visual thesis: the page is a place you fall into. The hero is the one big moment; every section below is calm and typographic.
- Hero focal asset: raymarched black hole (see `landing-page.md`).
- Type hierarchy: wide extended display for headings, neutral grotesque for body.
- Colour: Aurora (teal main, orange accent, magenta tertiary on a deep teal void). Orange is reserved for links and the single call to action per section.
- Motion narrative: orbit on pointer, fall-in on scroll, blur-in reveals, one orchestrated intro. Headings reveal word by word with a short stagger, then supporting copy.
- Smooth scroll: Lenis via GSAP's ticker (already installed). No second engine.
- Three.js: no. `ogl` for the hero only. No canvas anywhere else on the page.
- Asset provenance: no raster assets except what the owner supplies (photo, project screenshots). Icons from `@remixicon/vue`. Record the source of every supplied image in a comment next to its use.
- Static fallback: the hero needs a complete still frame for load time and for WebGL failure. Built as a CSS and inline SVG poster (`PosterRings.vue`), also selectable as Off in the hero settings.

## 3. Section sequence

| # | Section | Job | Content source |
|---|---|---|---|
| 1 | Horizon (hero) | Name, one line, one call to action, lensed sky | Owner writes the line |
| 2 | About | Who he is, in his own voice | Owner writes, 3 to 5 sentences |
| 3 | Things I've built | 3 to 4 projects the owner is proud of | Owner picks; one-line description each, link out |
| 4 | Now | What he is working on or learning this month | Owner writes, 2 to 3 lines, dated |
| 5 | Writing | Reserved space for the blog | Placeholder until the blog exists, then latest 3 posts |
| 6 | Find me | GitHub, email, any social he actually uses | Owner supplies links |

Nav: minimal, fixed, anchors to sections plus a Blog link once it exists (floating pill on desktop, bottom bar on mobile; see `navigation.md`). Footer: one line, year and name, in `app/layouts/default.vue`.

## 4. Section notes

1. **Horizon.** Name set large in the display face. One line under it. One call to action that scrolls to About. Letters of the name react to the cursor (see `landing-page.md` section 7). Nav and text are visible before the intro finishes.
2. **About.** One large statement across the width (`text-2xl` to `text-4xl`, display weight 500), under a small numbered label (`01 · About`). It is the About copy as one paragraph; scrolling lights its words up in order (section 5). The avatar sits to the right of it (about 14rem wide from `md`; stacked below the statement, smaller, on phones), so the right half of the section is not empty sky. An illustration is allowed here (see Avatar); a photo, if the owner supplies one later, would be a real photograph. No skill bars or percentage meters.
3. **Things I've built.** A list, not a card grid, under a small numbered label (`02 · Things I've built`). Each row: index number, a large Unbounded title (`text-2xl` to `text-3xl`), the one-line description, stack as plain text, and the link on the right. Rows differ in content, not in template styling. On pointer devices at `md` and wider the description and stack are hidden until the row is hovered or focused; below `md` (phones) they always show. The hovered row gets the beam border and a faint teal-to-magenta wash (`.beam-row`, `tailwind.css`): a conic streak runs around a 1.5px rounded outline with a blurred copy as glow, and the fill fades in through the registered `--wash` property. Hover never uses a flat fill or a cursor-following light: the sky backdrop already has a cursor lens, and a second one clashed. On touch devices (`isTouch()`) the row crossing a band at the middle of the screen takes the hover state (`.is-active`, set by an `IntersectionObserver` in `index.vue`), including the open description on touch tablets. No invented metrics, usage numbers or logos.
4. **Now.** Small, quiet, with a last-updated date. This is a text block, not a widget. It is a short dated log, newest first, under the label `03 · Now`: a thin vertical line with one dot per entry, the newest dot glowing orange. The three entries are drafts the owner should replace.
5. **Writing.** Label `04 · Writing`. Owner decision (overrides the earlier "do not fake post titles" rule): three placeholder rows (date "Coming soon", title, one line, a "Soon" pill, no links) so the section has weight before the blog exists. Replace them with the latest posts once there are any.
6. **Find me.** Four icons orbit a centre avatar (the same image as About, see Avatar), as morphing blobs. Each has a curved light streak that runs from the icon to the centre; there is no base line. Hovering an icon pauses the ring, shows its name, and draws its line in full while the other streaks fade out. No contact form. Names show on hover on desktop; below `md` (phones, no hover) each icon always has its name in a small pill under it; icons also carry `aria-label`s. The effect is plain CSS and SVG (`animate-orbit`, `animate-beam`, `animate-blob` in `tailwind.css`), no Inspira component: Inspira's AnimatedBeam measures its path once and cannot follow moving icons.

### Section labels

Every section is introduced by a small numbered label, not a large heading: `01 · About`, `02 · Things I've built`, `03 · Now`, `04 · Writing`, `05 · Find me` (`text-sm`, uppercase, wide tracking, muted). The large type on the page is the content itself (the About statement, the Built titles, the footer name), so the hero stays the one big heading. Labels reveal as a block, not word by word.

### Depth rail and footer

- `DepthRail.vue`: on `md` and wider, a thin fixed rail at the right edge with an orange glowing mark that sinks as the page scrolls (page progress from a `ScrollTrigger` on the shared Lenis ticker, written as `--p`), and a vertical "past the horizon" label that fades in with it. It lives inside `main` so it takes the dark tokens. Hidden on phones.
- `DepthRail` also writes the page's scroll progress as `--fall` (0..1, rounded to 1%) on `<html>`; the footer reads it. A scroll-driven colour shift of the teal accents toward orange ("redshift") was built and removed: the colours barely changed enough to read.
- Footer (`app/layouts/default.vue`): one huge, faint line, "Back to the horizon", with an arrow, that is also the link: it climbs to the top with the same long eased Lenis jump as the hero's "Fall in" (3.2 s, cubic ease-out). It is faint teal at rest and the footer's one orange on hover. The click handler needs `.prevent.stop`: Lenis intercepts every `href="#..."` click and would add its own jump to `#horizon`, which lands wrong because the hero is pinned (`SiteNav` handles the horizon the same way). Above it, the footer's top edge is a lit horizon line instead of a border: a 1px line (teal at the ends, orange in the middle) with a blurred glow, a faint teal bloom of light above it and a white-hot spark that runs along it every 9 s (the `waypoint-run` keyframes). It brightens from 45% to full as `--fall` rises, so it gets brighter as you approach. Spaghettification: the link's letters are split (`.spaghetti-letter`, `--k` 0..1 from the first letter to the last) and stretch vertically, with a little blur, as you reach the last 8% of the page, the right-hand letters most, toward the arrow; hovering or focusing the link relaxes them. The copyright line sits under it. An outlined name was tried first and dropped: stroking the variable display font shows its overlapping contours.

### Waypoint labels (replaced the arc dividers)

Each section label is a waypoint (`SectionLabel.vue`): a small glowing teal node, the numbered label, and a hairline running to the right that fades out, with a short orange streak travelling along it (`waypoint-run` in `tailwind.css`). Each label derives its streak's duration (5.5 to 7.9 s) and start offset from its section id, so the five are never in step. The node follows the scroll-spy: for the active section (the same `active-section` state that drives the nav pill, shared from `useActiveSection`) it is larger, glows, has a slow ping ring and a brighter label; the others are dim. It reads as a numbered stop on the fall and goes with the depth rail. The sections have no other divider. An arc over each section was tried first and dropped: it looked decorative and detached from the content (it pointed at nothing, repeated identically, and floated above the label).

### Loading screen

`HomeLoader` gates the home page on every full load (it is not shown again when navigating back to Home within a visit). Behind it a warp-tunnel starfield (a 2D canvas on GSAP's ticker, not a shader, so nothing compiles while the page loads) streaks stars out of the centre, faster and brighter as the progress climbs and stay at full-speed streaks at 100%; on entering they rush past faster still in a short jump. Faint drifting stars (the poster's star layers, global in `space-theme.css`) sit underneath. Over all of it a huge Unbounded percentage fills with a teal-to-orange gradient from the bottom as the load progresses, with a hairline bar (a white-hot comet at its head) and a haze that warms behind it. The number fills to 90% over about 6 s, a deliberate cheat that hides loading hiccups, then jumps to 100% once the page is ready and the bar becomes "Click to enter" ("Tap to enter" on touch). On entering, the content zooms at the viewer and blurs out while the stars jump and the overlay fades. A status line under the ring changes with the ring's percentage ("Charting the void" up to "Almost at the edge", then "The horizon awaits"); it is flavour text on the same timer, not real load stages. Once the prompt shows, a click or tap anywhere on the loader enters, and the pointer cursor shows over the whole screen. Ready means fonts, `window.load`, the saved hero settings and the hero's first drawn frame (skipped when quality is Off or WebGL2 is missing). After 10 s the button appears regardless. The hero's intro waits for the tap (`hold` prop), and Lenis is stopped until then.

## 5. Motion per section

- Hero: orbit on pointer, one-time intro sequence (name, line, call to action), scroll drives the fall-in.
- Sections 2 to 6: blur-in reveal on enter, word-by-word for headings only. Body copy reveals as a block.
- Built: About's `data-reveal="fill"` (same composable) is the one scrubbed text effect outside the fall-in: the words start at 0.2 opacity and rise to 1 in order as the paragraph crosses the screen (`top 80%` to `bottom 50%`, scrub 0.6). Headings About and Built use a plain block reveal, because they are small labels.
- Nothing is pinned except what the fall-in needs. Scrub only the fall-in. In shader mode the sections sit on a fixed starfield and nebula backdrop, and the empty stretch between the hero and About is a scroll-driven star rush (see `landing-page.md` section 7). Light mode, Still and Off keep the plain background.
- Built: `app/composables/useReveals.ts`. Everything is visible in the markup; `gsap.from` adds the hidden start state on the client, so a failed script or trigger never leaves content hidden. `data-reveal` on an element blurs and rises it at `top 88%`, every time it enters (it resets when fully out of view) (`data-delay` offsets it); `data-reveal="words"` splits a heading into words (stagger 0.07 s). Covered: the five section headings, the About text and avatar, each Built row, Now, the Writing slot and the Find me orbit. The triggers live in one `gsap.context`, reverted on unmount (which restores the heading text), so a route change leaves nothing behind. Inline styles are cleared after each reveal so no filter or layer stays on the page. The fall-in is described in `landing-page.md` section 7.
- No marquee, no custom cursor and no extra parallax unless a later pass finds the page flat.

## 6. Out of scope

- Accessibility and reduced motion (owner decision, see `design-system-plan.md`).
- Testimonials, logo wall, metrics, awards: none exist, so none are shown.
- Blog pages, project detail pages, light mode. Each gets its own plan.

## 6b. Open items from the layout rework

- Replace the draft Now entries and the placeholder Writing rows with real content.
- Not checked: the scroll fill mid-scroll, the waypoint labels, the Now log and the footer at phone width, and a real tablet.
- `pnpm build` has not been run since the rework.
- Findings from the last `audit-ai-design-slop` run (desktop and 375 px), still open except the first:
  - Done: the five waypoint streaks were in sync; each now has its own duration and offset.
  - Built descriptions show only for the hovered row on desktop, so four of five rows are bare titles at rest. Fix: a one-line teaser at rest, full text on hover.
  - Writing repeats "Coming soon" in the date column and "Soon" in the pill on every row. Drop one.
  - Now and Writing leave the right half of the page empty at desktop width (About already uses it).
  - The footer link is about 22% opacity and gets blurred by the stretch; on phones it reads as a smudge.
  - The labels are numbered 01 to 05 but the nav is not.
  - Find me shows icon names only on hover on desktop (phones show them at rest).

## 7. Copy

**About (decided)**

> Hardeep Kumar. I write software: websites, games, and AI things that run on my own machine. Django and Python first, then Vue and Nuxt. A game on itch.io. Local LLMs and Stable Diffusion when I'm curious what they'll do. Based in Jammu.

**AI (decided)**

> I make Stable Diffusion models and put them on Civitai. Luminaverse, Fantasm and Arc en Gowns are the best known. I also run LLMs on my own machine and try odd things with them. Nobody can explain what those do, me included.

No download counts or model totals on the page; they go stale and read as a pitch. Link: `https://civitai.com/user/wrench1815`.

**Games (decided)**

> Dead End Dailies is on itch.io. You run around a maze eating orbs while bots chase you. Got a pile more games on my drive, none finished.

Link: `https://wrench1815.itch.io/dead-end-dailies`. Optional image: one screenshot from the itch page (owner's own game); note the source in a code comment.

**Find me (decided so far)**

- GitHub: `wrench1815`
- Civitai: `https://civitai.com/user/wrench1815`
- itch.io: `https://wrench1815.itch.io`
- Twitter/X: `https://twitter.com/wrench1815`
- Email: still open.

**Hero line (decided)**

> I build things: websites, games, the occasional AI experiment.

Call to action: "Fall in" with a down arrow that bobs. It scrolls to About with an eased 2.8 s `lenis.scrollTo`.

**Web projects (draft copy, projects decided)**

Projects: Inforum, Upasthiti, this site. Product API was dropped.

- Inforum: a forum for students at my college. I wrote the backend in ASP.NET.
- Upasthiti: attendance tracking for a whole state. Django backend. Never finished.
- This site: the black hole is the reason it exists.

**Avatar (decided for now)**

Owner's own AI-generated image, saved as `public/avatar.webp` (1664x2432, WebP quality 82, about 180 KB; original PNG was 4.6 MB). Source: `https://civitai.com/images/25126355`. Display it small through `@nuxt/image` with explicit width and height. Keep that source in a comment next to its use. This is an illustration, not a photo; swap it if the owner later supplies a real photo.

**Now (drafts, newest first)**

> January 2027: Reworking the sections of this site below the hero.
> December 2026: Building this site: the black hole, the sky and the fall in.
> Ongoing: Running local LLMs to see what they do.

**Writing (placeholders)**

> Why the black hole came first. Notes on running LLMs locally. Making a Stable Diffusion model. Each with a one-line blurb and a "Soon" pill.

## 8. Open items for the owner

- Email address for Find me (or leave it out).
- Final wording of the web project lines.

## 9. Build order

1. Partly done: self-hosted fonts are in; the light/dark mode switch is built (`design-system-plan.md`, section 3).
2. Done: `app/pages/index.vue` with the six sections as static content and the nav.
3. Done: hero shader and intro (`landing-page.md`). The hero settings popover was audited with `audit-ai-design-slop` and fixed (mobile overlap, colour roles, scrollbar, FPS debug removed).
4. Done: scroll fall-in and section reveals.
5. Partly done: page title and description are set; the Open Graph image is not.
6. Partly done: `audit-ai-design-slop` was run on the reworked page (findings in section 6b). Not started: `pnpm build`, then check desktop and mobile widths for clipping and overflow again.
