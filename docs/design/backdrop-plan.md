# Backdrop plan: sky below the hero

Status: base built (live hero sky, same sway and twinkle; see `landing-page.md` section 7). Owner decision: keep it the same as the hero and decide extras later, so the CSS twinkle layers in sections 3 and 4 are dropped. Nebula colour gates and cursor lean were then added on request (see `landing-page.md` section 7). Dark mode only, as decided; light mode keeps the plain background. Off and Still no longer do: they follow the quality setting (`backdrop-quality-plan.md`, built; Still is now a set of tiled images, see its last sections).

## 1. Goal

The area below the hero should read as the same sky as the hero, not a different one: same stars, same nebula style, moving the same way, stars blinking, and with colour in the nebulas. It must stay cheap: the owner is sensitive to micro-stutter, and nothing may keep running without a reason.

## 2. What is wrong now (findings from the code)

| Issue | Cause |
|---|---|
| Moves the wrong way | The hero camera yaw is `cur.x * 0.5 + 0.15 * sin(t * 0.07)` (`HorizonHero.vue`). With the camera maths in `horizon.ts` a rising yaw moves the sky to the **right**. At `t = 0` the sway starts at 0 and goes right first; the mouse also pushes the sky toward the cursor side. The backdrop's CSS pan starts by moving the sky **left** (`translateX` 0 to -70vw). |
| No blinking | The hero twinkles each star: `tw = 0.78 + 0.22 * sin(uTime * (1.5 + 3 * tmp) + tmp * 40)`, so 1.5 to 4.5 rad/s, plus a per-star phase. The backdrop is baked once with a fixed `uTime`, so every star is frozen. |
| Nebula is only teal | `sky()` weights are teal `1.6`, magenta `0.55` gated by `smoothstep(0.50, 0.85, w.y)`, orange `0.30` gated by `smoothstep(0.60, 0.90, w.z)`. Those gates are rarely open, and the whole nebula is multiplied by `0.2`. In the hero the lensing and disk colour hide this; on a plain panorama it shows as teal only. |
| Does not follow the cursor | The hero sky leans toward the cursor (yaw up to 0.5). The backdrop ignores the pointer. |

## 3. Decisions to take

1. **Blinking, how.** Options:
   - **A. Live stars.** A second small shader pass for stars only, drawing every frame the backdrop is on screen (30 fps is enough for 1.5 to 4.5 rad/s), with pan and pointer lean done in the same shader. Exact match with the hero (per-star phase and rate). Cost: one ticker callback and one cheap full-screen pass (3 hash-grid star layers, no noise) while the backdrop is visible; it must be removed when the hero is on screen, the tab is hidden or the page is Off or Still.
   - **B. CSS twinkle groups (recommended).** Bake the faint stars into the panorama as now. Add a few star layers made of small radial-gradient dots (the technique the poster already uses), each layer fading in and out on its own period and delay with a CSS opacity animation. The compositor does all of it: no loop, no ticker callback, no draw calls. Per-star twinkle is approximated by 4 to 6 out-of-phase groups; at the hero's amplitude (22%) that reads as random shimmer. Cost: about 4 to 6 extra composited layers (a few MB each on desktop, much less on phones).
   - Recommendation: **B**. It keeps the rule that nothing runs per frame below the hero. Switch to **A** only if the grouping is visible in the browser.
2. **Pointer lean.** Add it (sky leans toward the cursor, like the hero), eased with `gsap.quickTo` on a wrapper, at about 60% of the hero's amplitude so the panorama edge is never reached. Mouse only; touch has none (the hero's gyroscope input is not used here). Say if this should be left out.

## 4. Work

1. **Direction.** Make the sway match the hero: the sky moves right first, then left, period about 90 s, sine easing, amplitude about 0.15 of the screen height in px. Replace the current 80 s linear-alternate keyframes (which start leftward) with keyframes that start at the left end and move right. Check by screenshotting the hero and the backdrop at the same moments.
2. **Colour.** In `skyBakeFragment` only (the hero is unchanged), add bake-time defines that open the magenta and orange gates (lower the `smoothstep` thresholds, raise the weights) and soften the dust lanes. The hero's `sky()` keeps its present values by default through `#ifndef`, the same way `NEB_GAIN` works now. Iterate on the baked image in the browser until teal, magenta and orange all show, without hurting text contrast (nebula stays low alpha near body text).
3. **Blinking** per decision 1 (B first): generate the dot layers in `SpaceBackdrop.vue`, same colours as `starLayer` (`LIGHT`, white, a few `ACCENT`), sizes like the hero's stars.
4. **Pointer lean** per decision 2.
5. **Keep:** the one-off bake and context release, vertical scroll parallax (0.12), the 1.7-screen panorama, dark mode only, shader mode only.

## 5. Checks

- Direction: hero and backdrop move the same way, at the same moments (screenshot pairs at two times and at both mouse extremes).
- Blink: stars visibly change brightness; no visible group seams.
- Colour: magenta and orange nebula visible in at least two places over the page; body text stays readable.
- Cost: draw calls 0 and ticker callbacks unchanged (2 below the hero) with B; with A measure the frame time of the star pass and confirm the callback is removed above the fold, in Off and Still, and when the tab is hidden.
- Pacing: frame times through the whole page at 375 px and at desktop; the one-off bake hitch measured.
- Hero unchanged: screenshot compare, since `skyLib` is shared.
- Docs: update `landing-page.md` section 7 and `home-page.md`.

## 6. Out of scope

Light mode treatment, Off and Still, and the star-rush void (unchanged).
