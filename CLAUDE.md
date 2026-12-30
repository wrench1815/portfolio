# Portfolio

Personal site for Hardeep: Nuxt, Tailwind, GSAP + Lenis, `ogl`. Space-themed ("Event Horizon"), with a blog to come.

## Design docs

Design docs are in `docs/design/`. Read them before any UI work:

- `docs/design/design-system-plan.md`: overall direction, what to keep, build order. Start here.
- `docs/design/landing-page.md`: spec for the black hole hero (physics model, layers, particles, sky, post-processing, interaction).
- `docs/design/palette.md`: Aurora colour values and their logic.
- `docs/design/references.md`: component and effect sites to browse or copy from (Inspira UI, nxui, others).

Key rules from them:

- Complete rewrite. Do not restore or reuse anything from the old site. `content/` is an inert old backup: don't base decisions on its structure or URLs.
- Smooth scroll is Lenis driven by GSAP's ticker (`app/plugins/lenis-gsap.client.ts`). Never add a second engine.
- Shaders use `ogl`, not Three.js. No raster assets for the hero.
- No daisyUI. Colours are Aurora CSS variables (`app/assets/css/space-theme.css`).
- Accessibility and reduced motion are out of scope (owner decision).
- Every new page sets its own title and description (SEO stack is kept).

## Ignore

This is a personal project. Do not use, suggest or mention any of the following:

- Unreal Engine skills and the unreal-mcp tools
- The `tpl-team` plugin and its rules (TopLearnr repos, `plan-task`, `open-mr`, GitLab MR/branch conventions)
- Slack tools
- GitLab tools

Write plans for this repo to `docs/design/`, not a workspace root.
