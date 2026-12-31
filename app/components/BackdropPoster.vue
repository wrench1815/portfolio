<script setup lang="ts">
// The CSS sky below the hero: the backdrop's counterpart of the hero poster (index.vue), shown for the Off
// setting and wherever the poster shows (loading, no WebGL2, lost context, Auto gave up). Pure CSS: a haze
// gradient over the page colour and the poster's two star layers (space-theme.css) with pointer or tilt
// parallax through --px/--py, which index.vue writes. Dark mode only. See backdrop-quality-plan.md.
defineProps<{ hidden: boolean }>()
</script>

<template>
  <div class="backdrop-poster" :class="{ 'is-hidden': hidden }" aria-hidden="true">
    <div class="poster-stars poster-stars-far" />
    <div class="poster-stars poster-stars-near" />
  </div>
</template>

<style>
.backdrop-poster {
  --px: 0;
  --py: 0;
  position: fixed;
  inset: 0;
  z-index: -10;
  overflow: hidden;
  pointer-events: none;
  /* The hero poster's haze, spread over the viewport: teal bands with a little magenta and orange. */
  background:
    radial-gradient(ellipse 60% 22% at 20% 78%, rgb(0 194 168 / 0.2), transparent 70%),
    radial-gradient(ellipse 50% 18% at 82% 66%, rgb(242 0 204 / 0.09), transparent 70%),
    radial-gradient(ellipse 70% 24% at 50% 42%, rgb(0 194 168 / 0.18), transparent 70%),
    radial-gradient(ellipse 45% 16% at 14% 22%, rgb(242 139 0 / 0.08), transparent 70%),
    radial-gradient(ellipse 55% 20% at 88% 10%, rgb(0 194 168 / 0.16), transparent 70%),
    var(--sp-bg);
}
/* Scroll drift (--sy is the scroll in px, written by index.vue): each star layer moves up by its own fraction
   of the scroll, the near one fastest, so the stars have depth against the content. The shift is taken
   modulo the layer's tile height, which makes the wrap a whole tile (seamless), and the layer reaches one
   tile above the screen so the shift never shows an edge. Transform only, so it stays on the compositor. */
.backdrop-poster .poster-stars-far {
  inset: -330px -30px -30px;
  transform: translate(calc(var(--px) * -6px), calc(var(--py) * -6px + mod(var(--sy, 0) * -0.1px, 300px)));
}
.backdrop-poster .poster-stars-near {
  inset: -410px -30px -30px;
  transform: translate(calc(var(--px) * -16px), calc(var(--py) * -14px + mod(var(--sy, 0) * -0.3px, 380px)));
}
/* Out of rendering while the shader backdrop is up (no layers to composite). */
.backdrop-poster.is-hidden {
  display: none;
}
:root[data-mode='light'] .backdrop-poster {
  display: none; /* dark mode only, as the shader backdrop */
}
</style>
