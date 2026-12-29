# Aurora palette

Locked colour palette for the portfolio rebuild, with the maths that produced it so any value can be regenerated.
Live tokens: `app/assets/css/space-theme.css` (dark by default, `data-mode="light"` override).

## How the colours were chosen

One main colour, then a golden-ratio rule (hue arithmetic in HSB):

| Step | Rule |
|---|---|
| Main | Pick one brand colour. Aurora main is teal `#00C2A8` (hue 172°, S 100%, B 76%). |
| Accent | Main hue − 137.5° (the golden angle), brightness 95%, saturation kept. |
| Light shade | Main with saturation × 0.382 (cut by 61.8%), brightness 81%. |
| Dark shade | Main with brightness × 0.382. |
| Tertiary | Main hue + 137.5°, brightness 95%. Used sparingly as a third voice. |

Why this rule: the accent always sits at a fixed, well-spread distance on the colour wheel, so the colours relate by construction instead of by taste.
The rule only produces what it produces, so the choice of main decides everything. Teal gives an orange accent, which suits a space/aurora theme.

Considered and rejected: a blue main gives acid lime (generic dark-tech look); a violet main gives green; a red main gives blue (maroon dark shade, wrong mood).
Material 3 tonal ramps (HCT) were also generated for comparison and dropped in favour of the rule above.

## Core four

| Role | Hex | Derivation |
|---|---|---|
| Main (teal) | `#00C2A8` | Chosen |
| Accent (orange) | `#F28B00` | Hue 34.5°, B 95% |
| Light shade | `#80CFC4` | S 38.2% of main, B 81% |
| Dark shade | `#004A40` | B × 0.382 |

## Extended tokens (a UI needs more than four colours)

Derived with the same hue, using fixed saturation/brightness steps.

| Token | Dark theme | Light theme | Derivation |
|---|---|---|---|
| `--sp-bg` | `#051A17` | `#EBFAF8` | Dark: S×0.8, B 10%. Light: S 6%, B 98% |
| `--sp-surface` | `#0D2B27` | `#F7FFFE` | Dark: S×0.7, B 17%. Light: S 3%, B 100% |
| `--sp-raised` | `#1C3D39` | `#FFFFFF` | Dark: S 55%, B 24% |
| `--sp-border` | `#2D524D` | `#B8E0DB` | Dark: S 45%, B 32%. Light: S 18%, B 88% |
| `--sp-text` | `#E6F5F3` | `#002C27` | Dark: S 6%, B 96%. Light: dark shade × 0.6 |
| `--sp-muted` | `#93B8B3` | `#1F4D46` | Dark: S 20%, B 72%. Light: S 60%, B 30% |
| `--sp-disabled` | `#476662` | `#80A8A2` | |
| `--sp-link` | `#00C2A8` | `#00806F` | Light needs a darker teal for text legibility |
| `--sp-main-hover` / `-press` | `#00A892` / `#008F7C` | same | B 66% / 56% |
| `--sp-accent-hover` | `#D17800` | same | B 82% |
| `--sp-tertiary` | `#F200CC` | same | Hue 309.5°, B 95% |
| `--sp-tertiary-soft` | `#F26DDD` | same | Same hue, S 55% |
| `--sp-danger` | `#F55045` | same | Hue 4°, S 72%, B 96% (orange is taken by the accent) |

Success state reuses the main teal; no extra green.

## Usage rules

- Dark is the primary theme. Light is built from the same hues and ships second.
- Teal leads. Orange is for hover, "live" and call-to-action moments. Magenta (tertiary) is for glows, charts and the black hole's outer ring only.
- Never use the full-strength teal as text on the light theme; use `--sp-link`.
- Do not introduce new hues. If a state needs a colour, derive it from these.

## Regenerating

HSB to hex, with `h` in degrees, `s` and `b` in 0..1.
Accent hue = (main hue − 137.5) mod 360. Tertiary hue = (main hue + 137.5) mod 360.
To change the brand, change the main and recompute every row above; the tokens file is the only place values live.
