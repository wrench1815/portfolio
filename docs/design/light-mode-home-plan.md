# Light mode on the home page

Status: built on `feat/light-mode-home`, uncommitted.

## Decision

The home content (everything under the nav) stays pale-on-dark in both modes. Light mode changes only the chrome: nav pill, corner controls and the mode toggle. The sky and hero were already dark in both modes (`51dd364`), so the content now matches them instead of reading the pale root tokens.

Implementation: `<main>` in `app/pages/index.vue` and the footer in `app/layouts/default.vue` carry `.space !bg-transparent` with `data-mode="dark"`, the same way the hero does, so they re-declare the dark tokens without painting a background.

## Layout (type-led, no panels)

- Headings are large (`text-4xl` up to `md:text-6xl`). About, Now and Writing are two columns on `md` and up (heading left, body right, `2fr/3fr`); Built and Find me stay full width.
- A hairline above each section (since replaced by the waypoint labels, see `home-page.md`).
- `.halo` (in `tailwind.css`): a soft text-shadow in the page background colour keeps text legible over bright stars. Under `.space` that is a dark halo.

## Also fixed

- A fixed dark plate (`.dark-plate`, `.space`, `-z-[11]`) under every backdrop in `index.vue`. During the fall-in the backdrops fade out, and in light mode the pale page showed through the transparent void canvas as a veil over the black hole. A dark background on the void canvas itself was tried first and hid the backdrop's stars from About onward, so the plate sits under the backdrops.

## Tried and rejected (do not retry)

- Frosted `.glass` panels, light and dark, with and without backdrop blur: too frosted at 85% tint; at the nav's recipe (bg 60% plus blur) readable but laggy on scroll, and generic without the blur. A look pass (corner gradients, glow edge, section indexes) did not fix "generic".
- Ink text with a halo on the dark sky in light mode: unreadable at any halo strength.
- Open options not taken: a pale "day side" ground below the hero in light mode (would end sky parity for the lower page), a dawn gradient on scroll, feathered light washes, small solid "instrument window" cards.

## To check before commit

Mobile at 375 px, Still and Off backdrops, `pnpm build`, the real hyperspace-jump toggle, and Writing: still empty ("Nothing yet."), see `design-system-plan.md` section 10 step 6.
