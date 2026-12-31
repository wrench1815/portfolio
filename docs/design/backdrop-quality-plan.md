# Backdrop quality plan: tiers, Auto, Still and Off for the sky below the hero

Status: built (steps 1 to 9; Auto's step-down was not exercised, see section 7). Read with `backdrop-plan.md` (what the backdrop is) and `landing-page.md` section 8 (the hero's tiers and settings). Where this plan conflicts with `backdrop-plan.md` ("Off, Still and light mode keep the plain background"), this plan wins for Off and Still. Light mode is unchanged: no backdrop.

Update: the Still setting no longer draws a live frame. It is now rendered as tiled images (nebula layered three times, stars in their own tiles, scroll drift and cursor shift); where sections 2 to 7 say Still draws one frame at rest, the last two sections ("Still as tiled images" and "Layered nebula") are current. Auto's last step (hold one frame) is unchanged.

## 1. Goal

The page backdrop should respond to every quality setting the way the hero does, in place and in step with the settings panel: Low, Medium, High pin a tier; Auto adapts and only steps down; Still draws one frame; Off is a CSS-only scene with no WebGL.

## 2. How the hero does it (reference)

- **Tiers.** `TIERS` carry `dpr`, `steps`, `oct`, `k`, `particles`, `bloom`. Only `dpr` and `oct` touch the sky; `oct` also drops the finest (130-cell) star layer at 2 and thins the nebula.
- **Auto.** Frame-time probe (`SLOW_MS` 22, `WINDOW` 45, 8 frames skipped after a change). Starts at High, or Medium on touch or under 768 px. Steps down only, then holds one frame (`stilled`), and hands over to the poster if that frame takes over 300 ms (`emit('off')`).
- **Still.** One frame at the device's starting tier, intro skipped, no loop, redrawn on resize only, no cursor or tilt. `index.vue` remounts the hero (key bump) when entering or leaving Still.
- **Off.** `HorizonHero` is not mounted. The poster (`.hero-fallback` in `index.vue`) shows: pure CSS, no raster. One gradient layer (teal, magenta and orange haze blobs over `--sp-bg`), two CSS star layers (`.poster-stars-far`, `.poster-stars-near`, in `space-theme.css`, shared with the loader), the ring black hole, mouse parallax through `--px`/`--py` (gsap `quickTo`), the gyroscope on touch. The same poster is the placeholder while the shader loads, and the fallback with no WebGL2, after a lost context, and after Auto gives up. It is dropped from rendering once the shader is live (`.poster-hidden`). It is in the server-rendered HTML, so it is right on first paint.

## 3. Findings (from the code)

1. **Already done (uncommitted).** The backdrop reads the hero's tier from shared state (`useState('hero-tier')`, set in `HorizonHero.applyTier`) and applies its own `{dpr, oct}` table: High 1 / 3, Medium 0.75 / 3, Low 0.5 / 2. Verified by pinning each tier.
2. **Lens ignores tiers.** The cursor lens is identical on every tier. Stars and nebula follow `oct`; nothing else scales.
3. **Auto is blind below the hero.** The probe runs on the hero's frames only, and the hero loop stops once the fall-in finishes (`heroFall.p` reaches 1). The backdrop is now uncapped (the 30 fps cap is gone), so nothing measures it.
4. **Auto to Still is not passed on.** When Auto gives up, the hero holds one frame but `shaderLive` stays true, so the backdrop keeps animating. Auto to Off already works: `autoOff` clears `shaderLive` and the backdrop unmounts.
5. **Still and Off have no backdrop.** `<SpaceBackdrop v-if="fallActive">`, and `fallActive` is `shaderLive && quality !== 'still' && quality !== 'off'`. It also gates `useHeroFall` and `useFallVoid`, which need an animating shader and stay off for Still and Off. The backdrop needs its own condition.
6. **The poster's pieces are reusable.** The two star layers and the haze gradient are plain CSS; only the rings and the hole are hero-specific. The mouse parallax is bound to the hero poster element only (`index.vue`, `gsap.quickTo` on `posterEl`), and the touch follower is gated on `!shaderLive`.
7. **The settings panel names the setting "Black hole quality"** (`HeroSettings.vue` lines 80 and 81). Once it also drives the sky below, the name is wrong.
8. **Nebula balance.** The backdrop defines `NEB_NORM`; the hero does not, so the hero's Low gets dimmer and drabber. Out of scope; noted for the owner.

## 4. Settings matrix (what each setting must do below)

| Setting | Hero | Below (new) |
|---|---|---|
| Off | CSS poster, no WebGL | CSS backdrop: haze gradient plus the two star layers, mouse parallax, tilt on touch; no canvas |
| Still | One frame, no loop | One frame when About enters; redraw on resize or tier change; no cursor lens, no sway, scroll parallax frozen |
| Auto | Probe, steps down, then Still, then poster | Own probe (hero's constants), starts at the hero's tier, steps down, then Still, then the CSS backdrop if the frame is over 300 ms; follows the hero into Still or Off |
| Low / Medium / High | Pinned tier | Same tier (`dpr`, `oct`, lens); no probe |
| Tilt (touch gyroscope) | Replaces the cursor | Same: leans the canvas (already) and the CSS layers (new) |
| Light mode | Hero stays a dark window | No backdrop of either kind (as now) |
| Theme animation, Hero text, Pull text | Own effects | Unaffected |
| Quality changed in the panel | Tier in place; remount only for Still | Switches in place; no reload, no flash, one WebGL context at a time |

## 5. Decisions (recommended answer first)

- **Cursor lens per tier:** on for High and Medium, off for Low. Alternative: on everywhere.
- **Cursor lens in Still:** off (the hero has no cursor or tilt in Still, and a lens needs a redraw on every pointer move).
- **Scroll parallax in Still and Off:** none. Off keeps the pointer parallax only, like the hero poster.
- **Off below shows whenever the hero poster shows:** Off, while loading, no WebGL2, lost context, Auto gave up. The rule is `!shaderLive`, the same as the hero's `poster-hidden`.
- **No scroll gate for the CSS backdrop at first:** the hero's poster covers it above the fold. Step 9 checks the seam where the hero scrolls away; if there is a visible edge, the backdrop fades in with the same `#about` trigger the canvas uses.
- **Panel label (decided by the owner):** rename "Black hole quality" to "Space quality" (heading and `aria-label`), and add "and the sky below" to the Off, Still and Auto hints only where it clarifies.
- **Backdrop tier table:** `{dpr, oct, lens}` as in finding 1 plus the lens decision; first pick, to tune by eye.

## 6. Work

1. `index.vue`: add `backdropLive = shaderLive && quality !== 'off'` and mount `<SpaceBackdrop :still="quality === 'still'" @off="..." />` on it. Add a `BackdropPoster` (new component) shown when `!shaderLive` or the backdrop reported off. Leave `fallActive` for the fall-in and the void.
2. `BackdropPoster.vue` (new): fixed, behind the content, `z-index` as the canvas, dark mode only. The haze gradient and the two star layers reused from `space-theme.css`. No animation of its own.
3. `index.vue`: bind the pointer and tilt parallax to the poster and the backdrop poster together (`quickTo` on both elements; the touch follower writes both), and keep the `!shaderLive` gate.
4. `SpaceBackdrop.vue`, tiers: add `lens` to the table; `uLens` 0 when the tier has none. `fit()` stays the one place a tier change is applied.
5. `SpaceBackdrop.vue`, Auto: when the hero's quality is Auto, probe frame time as the hero does; step down; at Low go to Still; if that frame takes over 300 ms emit `off`. Pinned tiers skip the probe and follow the hero.
6. `SpaceBackdrop.vue`, Still: no ticker. On entering About draw one frame (time fixed, `uPar` 0, lens 0, camera at rest); redraw on resize and tier change only; no pointer listener. Auto to Still from the hero: share a `hero-stilled` flag so the backdrop holds a frame when the hero does.
7. `HeroSettings.vue` (heading and `aria-label`, lines 80 and 81) and `useHeroSettings.ts` (`HERO_MODES` hints): "Black hole quality" becomes "Space quality"; hints say the sky below follows where that is true.
8. Docs: update `backdrop-plan.md`, `landing-page.md` sections 7 and 8, and `design-system-plan.md` section 10; replace "black hole quality" wherever the docs use the old name.
9. Seam check in the browser pane, in Off and in the poster fallback: scroll from the hero into About at desktop and phone widths and look for an edge or jump where the hero's poster ends and the fixed CSS backdrop shows. If there is one, add the `#about` fade-in (a class toggled by the same ScrollTrigger the canvas uses).

## 7. Checks

- Pin Low, Medium, High: canvas scale 0.5, 0.75, 1.0; Low has two star layers and no lens; no shader errors.
- Switch every pair of settings live in the panel (Off, Still, Auto, Low, Medium, High): the sky below follows with no reload, no flash, one WebGL context.
- Off: no canvas below, stars and haze visible, parallax follows the mouse; draw calls 0 while scrolling. Touch: tilt moves the layers.
- Still: stars and nebula below, no ticker callback, redraws on resize.
- Auto: throttle the GPU (dev tools) and confirm the backdrop steps down on its own while the hero is off screen, and that a slow single frame ends on the CSS backdrop.
- No WebGL2 (disabled in the browser): CSS backdrop below, as in the hero.
- Light mode: nothing below, in every setting.
- Panel: the heading and its `aria-label` read "Space quality"; no remaining "black hole quality" in `app/` or `docs/design/`.
- Seam (step 9): no visible edge or jump scrolling from the hero into About, in Off, Still and the fallback, at desktop and phone widths.
- Reload with each setting saved: no flash of the wrong look.
- `pnpm build` passes.

Seam (result): with Still, Off and the poster there is no fall-in to fade the hero out, and the hero's bottom edge met the sky below as a hard line (the two skies do not line up). Fixed in `index.vue`: the hero's visual layer gets `.hero-fade` only for Still (`quality === 'still'`), a CSS mask that fades its bottom 40% to transparent so the fixed backdrop shows through. The live tiers keep the fall-in and have no mask (an earlier condition, `!fallActive`, also fired while the shader loaded and flashed when it went live); Off and the poster are see-through (below). Checked at desktop width.

One star field for the whole page in Off (owner request): in dark mode the hero poster is see-through (`.hero-through`, an unscoped block at the end of `index.vue`): its own two star layers are hidden and its base colour dropped, so the page-wide CSS backdrop supplies the colour and the stars behind the hero too. The hero keeps its haze around the hole. The backdrop's star layers drift with scroll (`--sy`, the scroll in px, written from a scroll listener only while the CSS backdrop shows): the far layer at 0.1 and the near layer at 0.3 of the scroll, `translateY` taken modulo the tile height so the wrap is seamless, transform only. Light mode keeps the hero's own opaque background and stars (it is a dark window there and the backdrop is hidden). Do not use `:global(...) .child` in the scoped block: Vue compiled it to a rule on `:root` alone. Checked in the browser: hero background transparent, hero stars hidden, drift values as computed, light mode unchanged.

Switching from a live tier to Off or Still while scrolled down (fixed): `useHeroFall` removes the pin on teardown, which moves everything below the hero up, but it only called `ScrollTrigger.refresh()` when it built a pin. The reveal triggers kept their old positions, so the content in view stayed hidden (opacity 0, blur). It now refreshes after unpinning too.

## 8. Out of scope

Bloom for the backdrop, the star-rush void's quality (`useFallVoid` fixes its own `dpr` at 1.25), and the hero's `NEB_NORM`.

## Still as tiled images (experiment)

In Still the backdrop is no longer a WebGL canvas. `StillBackdrop.vue` draws two seamless tiles once with `skyTileFragment` (`app/shaders/horizon.ts`), turns them into blob URLs, releases the GL context, and repeats them by CSS over the page. Both layers drift with the scroll: the base (nebula and fine stars, 1024 px tile) at 0.3 of the scroll, the big stars (1280 px tile, a different period so the repeats do not line up) at 0.6, as a transform offset taken modulo the tile height.

- Seamless: every noise lattice and star grid wraps at the tile edge. Checked on the pixels: the base tile's opposite edges differ by less than neighbouring pixels do, and the star tile has no lit pixels on its edges.
- Cost: one draw of about 2.6 MP, at the hero tier's render scale. If a tile takes over 400 ms the backdrop falls back to the CSS one (Off). Nothing is drawn per frame, and no context stays alive.
- Differences from the live sky: the nebula band is a periodic cosine, not a direction, so the look is close but not identical. Tuned against the live Medium backdrop at the same scroll: magenta and orange gains cut (0.22 and 0.04) so the haze stays teal, fine layers at 34 and 60 cells per tile and big stars at 21, with star probabilities 0.09, 0.10 and 0.07 (half the live values, which read as busy at this scale) and radius factors 0.5, 0.45 and 0.28. The nebula was then toned down (gain 0.6, dust lanes darken by 0.5 instead of 0.85) because the contrast made the sky busy. Star radius is proportional to cell size, so each layer's size factor is set to keep its star size in px when the cell count changes.
- To undo: render `SpaceBackdrop` for `still` again in `index.vue` and delete `StillBackdrop.vue` and `skyTileFragment`.
- Cursor: the pointer shifts each tile layer opposite to it, 6 px (base) and 16 px (big stars) at the window edge, eased by a CSS transition on a wrapper (`.still-shift`) around each layer, so it never lags the scroll drift. No GPU work. Touch is ignored and the shift returns to 0 when the pointer leaves. There is no lens in Still: it would need a live GL patch and would soften the baked stars.

### Layered nebula (replaces the single base tile)

A single 1024 px base tile showed as a grid on very wide screens (the same diagonal blobs every 1024 px). The base is now three tiles: the nebula alone (opaque, 1024 px, drawn at half resolution since it is soft), the two fine star layers (transparent, 1024 px) and the big stars (transparent, 1280 px). The nebula is shown three times, screen-blended over `--sp-bg`: period 1.0, 1.41 and 1.9 times the tile, normal, mirrored and turned 180 degrees, at opacity 0.5, 0.4 and 0.3 and scroll fractions 0.12, 0.22 and 0.34. The periods do not line up, so no blob recurs at a fixed spacing. A mirrored or turned copy of a seamless tile still joins. Checked at 4K and 8K widths: no visible grid.

- Cost: the nebula fbm, the expensive part, runs on a quarter of the pixels, so GPU time is lower than the single base tile. Memory is about the same (three decoded tiles: 512x512, 1024x1024 and 1280x1280).
- Look: overlapping copies fill the dark gaps, so the haze is softer and more even than the single tile. To get structure back, lower the opacities of the second and third copies (`NEB_LAYERS` in `StillBackdrop.vue`).
- Stars are no longer darkened by dust lanes or brightened by the band, since they are separate tiles.
