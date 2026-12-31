# Landing page spec: the black hole hero

The landing page is the signature of the site. This file holds everything specific to it. Quality bar: a dense, detailed, physically grounded black hole with real infalling matter, over a rich nebula sky. Reference: the look of Gargantua in Interstellar. Colours: Aurora (`palette.md`), not the film's gold.

Status: built on `chore/clean-ui`. `HorizonHero.vue` and `app/shaders/horizon.ts` hold the shader (raymarched lensing, disk with Doppler and redshift, lensed sky), HDR bloom, the GPGPU particle swarm with lensed images, chromatic fringing, tiers and the frame-time probe. `HeroName.vue` pulls the name's letters toward the cursor. Not built: scroll fall-in (see `home-page.md`). Everything in the build steps in section 11 is done except the scroll fall-in. The first prototype (`/demo/horizon`) was deleted in the clean-slate reset and is not recoverable from git; the "Status in prototype" column in section 2 describes it.

Hero settings (not in the original spec): a floating button opens a popover; every choice is saved in `localStorage` (`hero-settings`) and restored on load. Quality, lightest first:

- Off: the poster, no WebGL. A static teal haze and sky, two star layers, and a group around the hole (`PosterRings.vue`): the shadow with a thin photon ring, six flat rings, a tilted disk of ellipse rings and a half-disc that hides the disk's far side. Rings are inline SVG, each its own layer spinning on a plain transform at a Keplerian speed (inner ring about 8 s a turn, like the shader's disk); the flat rings alternate direction, the disk keeps one. An SVG mask inside each graphic cuts an off-centre band from the ring's outer edge, which gives the broken, uneven edge that makes the spin visible; it is rasterised once. The mouse (or tilt) shifts the whole hole group, rolls the disk and parallaxes the stars.
- Still: one shader frame at the device's starting tier, then stops.
- The setting is named "Space quality" and also drives the sky below the hero (section 7, Backdrop).
- Auto: frame-time probe; steps down High, Medium, Low, then Still, and to Off if even one frame takes over 300 ms; never steps back up and never changes the saved choice.
- Fixed quality (accordion): Low, Medium, High.

The poster is the placeholder while the shader loads and the fallback without WebGL2. Once the shader canvas fully covers it, the poster layers are not rendered. The poster is sized so its hole matches the shader's: `index.vue` derives `--fv` from the same formula as `HorizonHero.vue` (`min(0.44 * height, 0.98 * distance to the nearer side)`) in CSS container units, so it is right on the first paint and the two swap without a size jump.

Changing quality switches tier in place (`HorizonHero` watches its `quality` prop): no remount, no new WebGL context, no stall, and the poster stays hidden. `index.vue` remounts it (key bump, poster back until live) only for Still, and when the hero was started on Low (256 particle grid) and the new tier needs the 512 one. Panel behaviour: the panel opens to the left of its button, which lives in the corner controls hub (`design-system-plan.md`, section 8); collapsing the hub closes it. Fixed quality, Hero text and Theme animation are accordions that start closed and open only when one of their options is active (for Theme animation, anything but the default). Theme animation (Hyperspace jump, Ring wipe, Instant) is shown everywhere; touch devices start on Instant until a choice is saved; see `design-system-plan.md`, section 3. The panel's height is capped to the viewport and it scrolls inside (a thin one-colour scrollbar; Lenis is told to ignore it with `data-lenis-prevent`); below `md` the cap also keeps it clear of the bottom nav. Magenta (`--sp-tertiary`) marks selected state only (ticks and toggle fills); chevrons and separators are neutral. There is no debug or FPS option.

Toggles: Hide text hides the hero text; Pull text in spirals the text toward the hole and shrinks it with distance, nothing hidden (both off by default). Tilt to look (touch devices only, on by default) uses the gyroscope as the cursor: it orbits the shader camera and drives the poster's parallax. Android Chrome needs HTTPS and no prompt; iOS Safari needs a tap, which the home page's tap-to-enter screen provides (the tap bubbles to a one-time window click listener that asks for motion access), so there is no separate prompt. Portrait only.

Deviations from this spec as built:

- Poster: CSS plus inline SVG (`index.vue`, `PosterRings.vue`; `--hole-x`/`--hole-y` shared with the shader) is the poster. A pre-rendered raster is dropped because the project rule is no raster assets for the hero.
- Spin: Schwarzschild only. The shadow is symmetric; a Kerr hole like Gargantua would be flattened and asymmetric.
- Particle lensing: point-mass lens equation (primary and secondary image), not the full strong-field result. Sprites and the raymarched disk do not occlude each other.
- Bloom: half-resolution on High, quarter on Medium, off on Low. Particle counts are 262k, 131k and 65k.
- Without `EXT_color_buffer_float` the scene shader finishes the image itself: no bloom, no particles.

## 1. Goals

- First viewport is the strongest authored moment: black hole, name, one line, one call to action.
- Detail and density: fine disk structure, many particles, visible inflow ("suction") toward the horizon.
- Interactive: the camera orbits with the cursor and falls in on scroll.
- Holds frame rate on mid-range hardware through quality tiers; degrades to a still image.

Non-goals: accessibility and reduced motion (owner decision), sound (removed), Three.js (use `ogl`).

## 2. Physics model (what "accurate" means here)

| Aspect | Model | Status in prototype |
|---|---|---|
| Light bending | Null geodesics in Schwarzschild spacetime, `rs = 1`, integrated per pixel (photon sphere 1.5, shadow radius about 2.6) | Done (approximate integrator) |
| Disk geometry | Thin disk in the equatorial plane, inner edge at ISCO = 3 rs, outer about 9 rs, with warped lensed images above and below the shadow | Done |
| Disk rotation | Keplerian angular velocity, omega proportional to r^(-3/2), so the inner disk visibly outpaces the outer | Done |
| Doppler beaming | Approaching side brighter, intensity scales with the Doppler factor to a power of about 3 to 4 | Partial (mild linear factor) |
| Gravitational redshift | Light from the inner disk dims and reddens toward the horizon | Missing |
| Temperature profile | T proportional to r^(-3/4), mapped to the Aurora ramp instead of blackbody | Partial |
| Spin | Kerr (Gargantua is near-extremal): flattened, asymmetric shadow | Not planned. Schwarzschild is accepted; note the difference |
| Photon ring | Thin bright ring from higher-order lensed images | Approximate glow only |

Decision: physics is "plausible and Interstellar-grade", not a research-grade renderer. Where accuracy and looks disagree, looks win, but keep the geometry correct.

## 3. Visual layers (back to front)

1. Sky: lensed star field and nebulae (section 5).
2. Volumetric disk: raymarched, with a dense procedural grain (fine dust and sparks) advected along orbits, so lensing is automatically correct.
3. Particle swarm: GPU particles for inflow and plunge (section 4), drawn with lensed positions.
4. Photon ring and glow.
5. Post-processing: bloom, grain, vignette, tone mapping (section 6).
6. DOM overlay: name, tagline, call to action, nav.

## 4. Particles and "suction"

Goal: tens to hundreds of thousands of particles that visibly orbit and spiral in.

- Engine: ogl GPGPU (float textures, WebGL2) ping-pong simulation, 256x256 (65k) on low, 512x512 (262k) on high.
- Dynamics: pseudo-Newtonian (Paczynski-Wiita) potential, so orbits are stable outside ISCO and plunge inside it. A small drag term makes particles lose angular momentum and spiral inward at the outer disk too.
- Plunge region: inside 3 rs particles fall almost radially; stretch them along their velocity (streaks) and redshift/dim them toward the horizon. Remove them at the horizon and respawn at a random outer radius and phase.
- Spawn: mostly in the disk plane with small vertical scatter; a minority as a thin outer cloud so the swarm reads as three-dimensional.
- Rendering: points as additive soft sprites, size by distance, colour by temperature through the Aurora ramp, brightness by Doppler factor.
- Lensing for particles: apply an analytic deflection to the projected position in the vertex shader (same field as the ray integrator). Hide particles behind the shadow by a screen-space mask. Particles behind the hole also show a secondary image above and below the shadow; this is the hardest part and may be approximated.
- Alternative if the analytic lensing looks wrong: raise the in-shader grain density and use fewer true particles for the infall streams only.
- Interaction: the cursor adds a small gravitational perturbation (particles nearby bend toward it).

Target density: the disk should look dense, with no visible gaps between particles at the default distance.

## 5. Sky and nebulae

- Stars: layered 3D hash grid with a magnitude distribution (many faint, few bright), colour temperature variation, twinkle. Sampled along the final, lensed ray direction so stars bend around the hole.
- Nebulae: several domain-warped fbm layers in direction space (no seams), tinted by Aurora (teal, magenta, orange wisps), with dust lanes that darken the stars behind them. Dense, not a flat gradient.
- Milky-Way style band across the sky for depth.
- Optional upgrade: raymarched volumetric nebula (a few steps) for parallax as the camera orbits.
- All sky colours come from the Aurora ramp; the void colour is the dark bg token.

## 6. Post-processing and quality

- Render the scene to a half-float target, then: threshold plus separable Gaussian bloom, composite, tone map, film grain, light vignette.
- Gentle chromatic fringing near the photon ring.
- Half-resolution bloom pass for cost.
- Dithering to avoid banding in the dark gradients.

## 7. Interaction

- Pointer: orbit the camera (yaw and a small pitch range, near edge-on by default).
- Scroll (built): the hero pins for 1.1 viewport heights while one scrubbed ScrollTrigger (`app/composables/useHeroFall.ts`) drives the fall. Progress `p` goes into `heroFall` (`app/utils/hero-fall.ts`) and `HorizonHero.vue` reads it every frame: the field of view narrows (`uScale` up to 4.2x on a smoothstep), the hole drifts to the screen centre and the camera pitch rises by up to 0.5 rad, so the disk opens up as it grows. The "Fall in" button scrolls to About with an eased 2.8 s `lenis.scrollTo` (the default anchor jump was too abrupt) and its arrow bobs. The hero text leaves first (rise, scale, blur and fade over the first 35%); the whole scene fades over the last quarter, so About arrives on the plain page background in both modes. No second ticker callback: the trigger rides Lenis' scroll events. The hero's render loop stops once `p` reaches 1 and restarts when the visitor scrolls back (draw calls measured: about 2000 per second while visible, 0 once faded). The trigger exists only while the shader is live and the quality is not Still or Off, so those settings (and the poster) scroll as before with no pin. A CSS-scale dive for the poster was tried and dropped: it flickered and fractured when scrolling back in. It is rebuilt when that condition changes, which keeps in-place tier switching intact (`props.quality` is untouched). Sections below use the blur-in reveal (`home-page.md` section 5).
- The fall between the hero and About (built, shader mode only): `app/composables/useFallVoid.ts` draws the hyperspace shader from the theme switch (`app/shaders/warp-jump.ts`, stars rushing outward from the screen centre) on a fixed canvas behind the content, only inside the stretch from 70% of the dive until About is near the top. Star position follows the scroll position, streak length follows `lenis.velocity` (eased), and the canvas opacity fades in and out at the ends. There is no ticker callback and no loop: it renders from the ScrollTrigger update, so it draws nothing while you are not scrolling. The WebGL context is created when the fall-in becomes active and released when it stops. Measured: 0 draw calls at rest in the void, ticker callbacks 3 at the top and 2 past the hero.
- Backdrop below the hero (built, shader mode and dark mode only): `app/components/SpaceBackdrop.vue` draws the hero's own sky live. `skyLiveFragment` (`app/shaders/horizon.ts`) uses the hero's `camera()` and `skyLib` (hash-grid stars with per-star twinkle, fbm nebula) with no black hole, so it has the same style, the same yaw sway (`0.15*sin(t*0.07)`, pitch `0.16 + 0.025*sin(t*0.11)`) and the same blinking. It leans toward the cursor like the hero (yaw `cur.x*0.5`, pitch `-cur.y*0.1`, same ease; gyroscope on touch) bends the stars around the cursor like a small black hole (a point-mass lens, `EINSTEIN = 0.05` of tan(angle), about 50 px: stars near the pointer are pushed outward into a ring around a dark core; the lens follows with a little drag, fades in on movement and out when the pointer leaves, mouse and pen only) and has scroll parallax: the whole sky (nebula included) tilts with 0.06 of the scroll, and only the biggest star layer adds its own shift (`PAR(0.30)` in `skyLib`, on only with `SKY_PARALLAX`); the two smaller layers stay fixed to the sky. That layer is drawn by `starLayerFlat`, a flat 2D hash grid on the view plane with a one-pixel minimum star size, so scrolling slides it rigidly (the 3D lattice the hero uses made stars fade in and out when shifted, which read as sparkle) and its stars are scaled to match the other layers. Nebula colour: the live pass uses `NEB_NORM` (noise rescaled so 3 octaves keep the 5-octave balance) and opens the magenta gate wider than the hero and keeps orange to a trace, so the orange links stay clear (`MAG_*`, `ORG_*` defines in `skyLib`, hero defaults unchanged), because the hero gets most of its colour from the disk. Cost control: a gsap ticker callback exists only from About entering the viewport on, at the display's frame rate (a 30 fps cap made the stars lag the smooth scroll); nothing draws above that. Quality follows the setting like the hero (`backdrop-quality-plan.md`): High, Medium and Low use the hero's tier through shared state (`hero-tier`) with the backdrop's own table (High dpr 1, 3 octaves, lens; Medium dpr 0.75, 3 octaves, lens; Low dpr 0.5, 2 octaves, no lens, so the finest star layer drops); Auto starts at the hero's tier and runs its own probe (the hero stops drawing after the fall-in), stepping down, then Still, then the CSS backdrop if a held frame takes over 300 ms; the Still setting is `StillBackdrop.vue`: three seamless tiles drawn once (the nebula at half resolution, shown three times at different sizes and orientations and screen-blended so it does not repeat on wide screens; the fine and the big stars as transparent tiles), turned into images and repeated by CSS with scroll drift and a small cursor shift, so there is no live canvas and no lens; Auto's last step (hold one frame, reached through `hero-stilled`) keeps using the live pass drawn once at rest; Off, and any time the hero poster shows, is `BackdropPoster.vue` (CSS haze, the poster's two star layers, pointer or tilt parallax). Light mode has no backdrop of either kind. See `backdrop-plan.md`.
- Letters of the name are pulled toward the cursor (exists in the prototype).
- Touch: the gyroscope orbits the camera (Tilt to look, on by default; iOS asks for motion access with a tap). Without it, a slow automatic drift; no pointer needed.

## 8. Performance budget and tiers

| Tier | Resolution scale | Ray steps | Particles | Bloom |
|---|---|---|---|---|
| High | DPR up to 1.5 | 150 | 262k | Full |
| Medium | DPR 1.0 | 100 | 131k | Half-res |
| Low | DPR 0.75 | 64 | 65k | Off |
| Fallback | none | none | none | CSS and SVG poster |

- Choose the tier from a short startup frame-time probe, and downgrade at runtime if frames drop.
- Pause rendering when the tab is hidden or the hero scrolls out of view.
- Poster: the CSS and SVG poster is used for no-WebGL, context loss, as the first frame and as the Off setting (no raster).
- Requirements: WebGL2 and float render targets. Check for them and fall back otherwise.

## 9. Themes

- Dark mode: full effect on the dark bg token.
- Light mode: the hero stays a dark "window into space" (rounded panel or full-bleed with a dark void); the nav and surrounding sections use the light tokens. No separate light shader.

## 10. Landing page content (placeholders to replace)

| Block | Content |
|---|---|
| Hero | Name "Hardeep", one-line role, call to action to the work |
| About teaser | Two sentences on what you build |
| Selected work | 3 projects, text-only rows (content source TBD) |
| Experience teaser | Latest role (content source TBD) |
| Contact | Email and links |

Final copy, tagline and links still to be provided by the owner.

## 11. Implementation steps

1. Extract the shader into a `HorizonHero` component with tiered settings and a poster.
2. Upgrade the disk: gravitational redshift, stronger Doppler beaming, fine grain.
3. Add the sky: layered stars, multi-layer nebulae, dust lanes.
4. Add the GPGPU particle swarm and lensed rendering.
5. Add post-processing (bloom, grain, tone map).
6. Add tiers, probe, pause logic and the poster fallback.
7. Wire the overlay content (done) and scroll fall-in (done); check in the browser pane at desktop and mobile sizes.

## 12. Risks

- Cost: ray steps, particles and bloom together can exceed the budget on integrated GPUs; tiers and the probe exist for this.
- Particle lensing correctness is hard; a hybrid with in-shader grain is the fallback plan.
- Float render target support varies; the fallback path must work without it.
- Banding in dark gradients; use dithering.
- The look will need several tuning passes against the reference; plan for iteration.

## 13. Decisions

- Hero in light mode: stays a dark window into space. No light shader.
- Priority on limited hardware: particles first. Lower tiers simplify nebula layers before thinning the particle swarm.
- Black hole type: Schwarzschild (symmetric). A hint of spin may be faked later with an off-centre ring and a one-sided glow.
