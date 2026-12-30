---
name: inspira-ui
description: Add an Inspira UI or nxui component (animated Vue/Nuxt copy-paste component such as border beams, aurora or grid backgrounds, text effects, switches) to this portfolio. Use when a task asks for an Inspira UI or nxui component, a fancy animated effect from inspira-ui.com or nxui.geoql.in, or mentions unovue/inspira-ui or vinayakkulkarni/nxui.
---

# Adding Inspira UI and nxui components

Two sources, one workflow. Inspira (GitHub, below) is the default. nxui is the second source: see "nxui as a source" near the end. Everything else (placement, tokens, client-only rules, one component at a time) applies to both.

Inspira UI is a copy-paste registry, not an npm package. Source of truth is GitHub (`unovue/inspira-ui`, branch `main`). The docs site (inspira-ui.com) is unreliable (components page 404, `llms.txt` 500), so do not depend on it, and do not assume a shadcn-vue CLI install works.

## Already set up

- Smooth scroll is Lenis driven by GSAP's ticker; do not add another scroll or animation loop. Shaders use `ogl`, not Three.js.
- Packages installed: `@vueuse/core`, `motion-v`, `tw-animate-css`, `@inspira-ui/plugins`.
- `app/assets/css/tailwind.css` already has: `tw-animate-css`, the Inspira Tailwind plugin (`.bg-grid*`, `.bg-dot`, `--<color>-<shade>` variables), a `dark:` variant tied to `data-mode='dark'`, and a `@theme inline` block mapping shadcn-style tokens (`background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `ring`, ...) onto the Aurora variables in `app/assets/css/space-theme.css`.
- Do NOT redefine those tokens, and do not paste Inspira's shadcn `:root` / `.dark` blocks: they would override the Aurora palette. There is no daisyUI.
- `cn()` comes from `@inspira-ui/plugins`. No `clsx` / `tailwind-merge` install and no local `lib/utils` needed.

## Workflow

1. **Find the component.** List the folders in `app/components/inspira/ui/` of the repo, one folder per component, kebab-case:
   `gh api repos/unovue/inspira-ui/contents/app/components/inspira/ui --jq '.[].name'`

   **Browsing for ideas:** the repo has no category index, so group the names yourself by keyword (`*background*`, `*text*`, `*button*`, `*cursor*`, `*card*`, ...) and offer the user 3 to 5 candidates. For each shortlisted candidate, show its third-party imports and so its cost before the user chooses (never fetch all ~120 components):
   `curl -s <raw .vue URL> | grep -E "^import .* from ['\"][^.~@]|^import .* from ['\"]@[a-z]"`
   Rough weight guide: CSS-only or `motion-v` is cheap; `ogl` is moderate; `three`, `gsap` and `@tresjs/*` are heavy. A relative import (`../other-component`) means a sibling that must be copied too.
2. **Fetch the source.** Each folder holds `<PascalName>.vue` (sometimes more files) and `index.ts`:
   `https://raw.githubusercontent.com/unovue/inspira-ui/main/app/components/inspira/ui/<kebab-name>/<PascalName>.vue`
   List the folder first (`gh api .../ui/<kebab-name>`) so no sibling file is missed.
3. **Read every import before copying.** Report to the user any package beyond the four above (`three`, `ogl`, `gsap`, `@tresjs/nuxt`, icon libs, ...) and what it costs in bundle size. Install only after the user agrees. This is a portfolio: prefer light components.
4. **Place it** at `app/components/Inspira/<PascalName>/<PascalName>.vue` (PascalCase folders, like `AnimatedBackground/`). Nuxt auto-imports it as `<InspiraPascalName>`. Fix any imports that point at Inspira's own paths (`~/components/inspira/...`, `@/lib/utils`) to the new location, and keep any attribution comment from the source (MIT).
5. **Adapt to project tokens.** Replace hard-coded colours with the Aurora tokens (`bg-background`, `text-primary`, `text-accent`, `border-border`, or `var(--sp-*)` directly). Never use `Math.random()` for colour choice; derive it deterministically.
6. **Check interactions with existing features:**
   - Both modes (`data-mode` dark and light): look at the component in each.
   - SSR and client-only: see "Client-only rendering" below.
7. **Verify.** Run `pnpm build` (or `pnpm dev` and look at the page). Report what was and was not checked.

## Client-only rendering (WebGL, canvas, `window` / `document`)

Source: Nuxt 4 docs (`<ClientOnly>`, components directory, lazy hydration). This site is prerendered, so server HTML must not touch browser APIs.

1. **First read the component.** If `window`, `document`, `requestAnimationFrame` or WebGL (`ogl`, `three`) are used only inside `onMounted` / event handlers, it is SSR-safe as is (`RibbonBackground` + `ShaderToy` rendered fine this way). If they run at setup time or at module top level, it is not.
2. **Not SSR-safe, or canvas-only:** wrap the usage in `<ClientOnly>` and give it a `#fallback` slot with the same size as the final element (for example a `div` with the same height and `bg-card`) so the layout does not shift. Content inside `<ClientOnly>` is dropped from the server build, so CSS used only there may not be inlined in the first HTML.
3. **Never needed on the server:** name the file `Thing.client.vue`. It then renders only after mount. This works only through auto-import or `#components`, not an explicit import of the file path. Pass attributes sparingly, since the server renders only a placeholder.
4. **Below the fold or heavy:** use the `Lazy` prefix with a hydration strategy, for example `<LazyInspiraRibbonBackground hydrate-on-visible />`. One strategy per component, written in the template (not via `v-bind` objects). A prop change triggers hydration immediately. `hydrate-on-visible` only delays hydration, the server still renders the markup, so combine it with `<ClientOnly>` if the server cannot render it. Lazy hydration is on by default in Nuxt 4, no flag needed. Avoid `hydrate-never` on interactive components.
5. If a hydration mismatch warning appears in dev, the component is rendering different output on server and client. Fix it with `<ClientOnly>` instead of hiding the warning.
6. Always-running shaders cost GPU. Prefer a short-lived or in-view effect, and check it on a phone-sized viewport.

The Nuxt docs do not cover `onMounted` versus `import.meta.client` guards or prerender-specific mismatches; rule 1 comes from practice in this repo, not from the docs.

## Learned from testing BorderBeam

- Copy only the `.vue`; `index.ts` (a barrel export) is not needed because Nuxt auto-imports.
- Pass theme tokens through props instead of editing the source, e.g. `color-from="var(--color-primary)"` (maps to `--sp-main`). Props that feed `v-bind()` in CSS accept `var(...)` strings.
- Upstream bug: `BorderBeam` defaults `duration` to `15000` but renders it as seconds. Always pass `:duration` (about 8 to 15). Check other components for the same ms/s mismatch.
- `pnpm build` takes about 20 s. A page that uses the component gets its own CSS chunk in `.output/public/_nuxt/`; Tailwind arbitrary classes land in the main CSS.
- Components can depend on sibling folders (`RibbonBackground` imports `../shader-toy`, which needs `ogl`). Read the imports of every file you copy, recursively, and report the extra package (`ogl` is the light WebGL option; `three` is heavy).
- Nuxt scans `.ts` files inside `app/components/` as components. A helper like `InspiraShaderToy.ts` next to `ShaderToy.vue` collides on the component name. Put non-component `.ts` files in `app/utils/` (kebab-case file name, e.g. `inspira-shader-toy.ts`) and import them via `~/utils/...`.
- Under our folder layout `<ShaderToy>` would resolve to `<InspiraShaderToy>`. Import sibling components explicitly instead of relying on auto-import.
- Some components only accept `#hex` colours (`RibbonBackground` parses hex), so `var(--color-*)` does not work there. Pass Aurora hex values from `space-theme.css`, and use a `transparent` prop if the component has one.
- After `pnpm add` while `pnpm dev` runs, Vite re-optimises and may reload once. Add the package to `vite.optimizeDeps.include` only if it keeps reloading.
- A temporary page such as `app/pages/inspira-test.vue` is fine for testing. Delete it afterwards.
- After adding a new page while `pnpm dev` is running, the dev server can miss it: the route returns 404 or the page renders without its Tailwind classes (utilities never generated). Renaming the file does not always help. Restart the dev server, then re-check computed styles before judging any visual result.

## nxui as a source

nxui (nxui.geoql.in, repo `vinayakkulkarni/nxui`, MIT, about 388 components, small one-person project) uses the same copy-paste model. Use it when Inspira has no match.

- **Never run the shadcn-vue CLI** (`npx shadcn-vue add ...`). It needs a `components.json`, can write its own CSS variables over the Aurora tokens, and installs packages unasked.
- **Fetch the registry JSON instead:** `curl -s https://nxui.geoql.in/r/<kebab-name>.json`. It holds `dependencies`, `registryDependencies` and a `files` array with `path` and inline `content`. Print the dependencies and each file's imports first, and report any package beyond `motion-v` and `@vueuse/core` before copying.
- **Browse:** the site's gallery lists categories; the per-component page is `https://nxui.geoql.in/docs/<category>/<name>`.
- **Place it** like Inspira: the `.vue` at `app/components/<PascalName>/<PascalName>.vue`; non-component `.ts` files (`*-engine.ts`, `types.ts`, `shader.ts`) in `app/utils/` with kebab-case names and imports fixed. Drop `index.ts`.
- Same adaptation steps: Aurora tokens, both modes, client-only rules, `pnpm build`. Keep the MIT attribution comment.
- Weight check: shader or engine files (`shader.ts`, `*-engine.ts`) are large; check file sizes in the JSON before choosing.

## Rules

- Copy one component at a time. Do not bulk-import the registry.
- If a component needs a Tailwind keyframe or utility that is missing, add it to `app/assets/css/tailwind.css` (the existing `@utility` / `@keyframes` pattern), not inline in the component.
- If GitHub paths no longer match the layout above, stop and tell the user instead of guessing.
