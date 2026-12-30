<script setup lang="ts">
// The CSS poster's rings as inline SVG (vector, crisp at any density). Every ring is its own small layer
// that spins with a plain transform, at a Keplerian speed like the shader's disk (omega ~ r^-1.5, the
// inner ring about 7 s a turn). The flat rings alternate direction; the disk keeps one direction.
// An SVG mask cuts an off-centre band out of each ring (the broken outer edge); it sits inside the
// graphic, so it is rasterised once and never redone per frame.
// Units are percent of --fv (from index.vue): the poster's scale, chosen so the hole is the same size as
// the shader's, so the two swap without a jump.
type Ring = [inner: number, outer: number, rgb: string, alpha: number]

const circle = (cx: number, cy: number, r: number) =>
  `M${(cx - r).toFixed(3)} ${cy.toFixed(3)}a${r.toFixed(3)} ${r.toFixed(3)} 0 1 0 ${(2 * r).toFixed(3)} 0a${r.toFixed(3)} ${r.toFixed(3)} 0 1 0 ${(-2 * r).toFixed(3)} 0Z`
// Concatenated annuli with fill-rule evenodd alternate filled and empty, so one path holds several.
const annulus = (a: number, b: number, cx = 0, cy = 0) => circle(cx, cy, b) + circle(cx, cy, a)

const period = (r: number) => 7 * Math.pow(r / 12, 1.5) // seconds per turn

// One layer: rings that share a speed, with the cut bands (width w below each outer edge, centred
// `shift` units off the hole at angle `phi`).
function layer(rings: Ring[], w: number, shift: number, phi: number, dir: 1 | -1) {
  const outer = Math.max(...rings.map((r) => r[1]))
  const mean = rings.reduce((t, r) => t + (r[0] + r[1]) / 2, 0) / rings.length
  const dx = shift * Math.cos(phi)
  const dy = shift * Math.sin(phi)
  return {
    k: outer + 1,
    secs: period(mean).toFixed(1),
    dir: dir < 0 ? 'reverse' : 'normal',
    paths: rings.map((r) => ({ d: annulus(r[0], r[1]), fill: `rgb(${r[2]})`, op: r[3] })),
    cut: rings.map((r) => annulus(r[1] - w, r[1], dx, dy)).join(''),
  }
}

const flat: Ring[] = [
  [12.6, 13.85, '255 170 70', 0.95],
  [14.6, 15.85, '242 120 40', 0.85],
  [17, 18.25, '242 0 204', 0.7],
  [19.8, 20.95, '242 0 204', 0.45],
  [23, 24.15, '0 194 168', 0.4],
  [26.8, 27.95, '0 194 168', 0.25],
]
// Alternating directions, a different cut offset on each.
const rings = flat.map((r, i) => layer([r], 0.7, i < 3 ? 0.8 : 1.2, i * 2.1, i % 2 ? -1 : 1))

// Tilted disk: seen edge-on, so the same kind of rings in pairs, squashed by the wrapper; one direction.
const diskRings: Ring[] = [
  [12, 13.8, '255 244 224', 1],
  [14.6, 16.4, '255 190 100', 1],
  [17.6, 19.4, '255 150 60', 0.9],
  [21, 22.8, '242 0 204', 0.75],
  [25, 26.8, '242 0 204', 0.5],
  [29.5, 31.3, '0 194 168', 0.4],
]
const disk = [0, 2, 4].map((i) => layer(diskRings.slice(i, i + 2), 0.9, 0.9, i, 1))
const view = (k: number) => `${-k} ${-k} ${2 * k} ${2 * k}`
const spinStyle = (l: { k: number; secs: string; dir: string }) => ({
  '--k': l.k,
  animationDuration: `${l.secs}s`,
  animationDirection: l.dir,
})
</script>

<template>
  <!-- One parent for everything around the hole, so the mouse or the tilt shifts it as a whole (depth). -->
  <div class="poster-hole" aria-hidden="true">
    <!-- Teal haze around the hole with faint dark ripple bands, like the shader's lensed sky. -->
    <div class="poster-haze" />
    <!-- Shadow and the thin photon ring. -->
    <svg class="poster-svg" style="--k: 12" viewBox="-12 -12 24 24">
      <circle r="10.75" fill="#000" />
      <circle r="11.05" fill="none" stroke="rgb(255 244 224)" stroke-width="0.5" />
    </svg>
    <svg v-for="(l, i) in rings" :key="`r${i}`" class="poster-svg poster-spin" :style="spinStyle(l)" :viewBox="view(l.k)">
      <mask :id="`pr-${i}`" maskUnits="userSpaceOnUse" :x="-l.k" :y="-l.k" :width="2 * l.k" :height="2 * l.k">
        <rect :x="-l.k" :y="-l.k" :width="2 * l.k" :height="2 * l.k" fill="#fff" />
        <path :d="l.cut" fill="#000" fill-rule="evenodd" />
      </mask>
      <g :mask="`url(#pr-${i})`">
        <path v-for="p in l.paths" :key="p.d" :d="p.d" :fill="p.fill" :fill-opacity="p.op" fill-rule="evenodd" />
      </g>
    </svg>
    <div class="poster-disk">
      <svg v-for="(l, i) in disk" :key="`d${i}`" class="poster-svg poster-spin" :style="spinStyle(l)" :viewBox="view(l.k)">
        <mask :id="`pd-${i}`" maskUnits="userSpaceOnUse" :x="-l.k" :y="-l.k" :width="2 * l.k" :height="2 * l.k">
          <rect :x="-l.k" :y="-l.k" :width="2 * l.k" :height="2 * l.k" fill="#fff" />
          <path :d="l.cut" fill="#000" fill-rule="evenodd" />
        </mask>
        <g :mask="`url(#pd-${i})`">
          <path v-for="p in l.paths" :key="p.d" :d="p.d" :fill="p.fill" :fill-opacity="p.op" fill-rule="evenodd" />
        </g>
      </svg>
    </div>
    <!-- The far half of the disk passes behind the hole: a black half-disc over the shadow, along the disk's tilt. -->
    <svg class="poster-svg poster-occlude" style="--k: 11" viewBox="-11 -11 22 22">
      <path d="M-10.75 0A10.75 10.75 0 0 1 10.75 0Z" fill="#000" />
    </svg>
  </div>
</template>

<style>
.poster-haze {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(circle var(--fv) at var(--hole-x) var(--hole-y), transparent 0, transparent 14.0%, rgb(0 0 0 / 0.061) 14.0%, rgb(0 0 0 / 0.061) 16.5%, transparent 16.5%, transparent 19.5%, rgb(0 0 0 / 0.053) 19.5%, rgb(0 0 0 / 0.053) 22.0%, transparent 22.0%, transparent 25.0%, rgb(0 0 0 / 0.046) 25.0%, rgb(0 0 0 / 0.046) 27.5%, transparent 27.5%, transparent 30.5%, rgb(0 0 0 / 0.038) 30.5%, rgb(0 0 0 / 0.038) 33.0%, transparent 33.0%, transparent 36.0%, rgb(0 0 0 / 0.03) 36.0%, rgb(0 0 0 / 0.03) 38.5%, transparent 38.5%, transparent 41.5%, rgb(0 0 0 / 0.023) 41.5%, rgb(0 0 0 / 0.023) 44.0%, transparent 44.0%, transparent 47.0%, rgb(0 0 0 / 0.015) 47.0%, rgb(0 0 0 / 0.015) 49.5%, transparent 49.5%, transparent 52.5%, rgb(0 0 0 / 0.008) 52.5%, rgb(0 0 0 / 0.008) 55.0%, transparent 55.0%),
    radial-gradient(circle var(--fv) at var(--hole-x) var(--hole-y), transparent 0 10.8%, rgb(0 194 168 / 0.42) 11.4%, rgb(0 194 168 / 0.22) 20%, rgb(0 194 168 / 0.08) 38%, transparent 58%);
}
.poster-svg {
  position: absolute;
  pointer-events: none;
  width: calc(var(--fv) * var(--k) / 50);
  height: calc(var(--fv) * var(--k) / 50);
  left: calc(var(--hole-x) - var(--fv) * var(--k) / 100);
  top: calc(var(--hole-y) - var(--fv) * var(--k) / 100);
  overflow: visible;
}
.poster-spin {
  animation-name: poster-spin;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform; /* keeps each ring's raster fixed while a parent scales (the Off fall-in) */
}
@keyframes poster-spin {
  to {
    transform: rotate(360deg);
  }
}
/* Tilted disk: the wrapper tilts and squashes; the mouse or the gyroscope opens and rolls it. */
.poster-disk {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform-origin: var(--hole-x) var(--hole-y);
  transform: rotate(calc(-7deg + var(--px) * 6deg)) scaleY(calc(0.15 - var(--py) * 0.08));
  will-change: transform;
}
.poster-occlude {
  transform: rotate(calc(-7deg + var(--px) * 6deg));
  will-change: transform;
}
.poster-hole {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform: translate(calc(var(--px) * -12px), calc(var(--py) * -9px));
  will-change: transform;
}
</style>
