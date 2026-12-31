<!-- Horizon arc above a section: a teal curve with an orange streak travelling along it (same `beam` keyframes
     as the Find me spokes). Drop it as the first child of a `.sect-rule` block. -->
<template>
  <svg
    viewBox="0 0 1000 48"
    class="pointer-events-none absolute inset-x-0 -top-[4.5rem] h-auto w-full overflow-visible [mask-image:linear-gradient(90deg,#000_35%,transparent_85%)]"
    fill="none"
    aria-hidden="true"
  >
    <path d="M0 48 A500 48 0 0 1 1000 48" stroke="var(--sp-main)" stroke-width="2" opacity="0.85" />
    <path
      d="M0 48 A500 48 0 0 1 1000 48"
      pathLength="100"
      stroke="var(--sp-accent)"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-dasharray="14 400"
      stroke-dashoffset="14"
      class="animate-beam [animation-duration:6s]"
    />
  </svg>
</template>
