<script setup lang="ts">
// `section` is the id of the section this label opens: its node glows while that section is the active one
// (the same scroll-spy state as the nav pill, see useActiveSection).
const props = defineProps<{ section: string }>()
const active = useState<string>('active-section', () => '')
const isActive = computed(() => active.value === props.section)
</script>

<!-- Section label as a waypoint: a glowing node, the numbered label, and a hairline that fades to the right with
     an orange streak travelling along it. Put the label text in the slot, e.g. "01 · About". -->
<template>
  <div class="flex items-center gap-4">
    <span class="relative grid size-2.5 shrink-0 place-items-center" aria-hidden="true">
      <!-- Soft ping ring, only on the active section. -->
      <span
        class="absolute inset-0 rounded-full bg-[var(--sp-main)] transition-opacity duration-500 animate-ping [animation-duration:2.4s]"
        :class="isActive ? 'opacity-60' : 'opacity-0'"
      />
      <span
        class="relative size-2.5 rounded-full bg-[var(--sp-main)] transition-all duration-500"
        :class="isActive ? 'scale-125 shadow-[0_0_18px_var(--sp-main)]' : 'opacity-35 shadow-none'"
      />
    </span>
    <h2
      class="shrink-0 text-sm uppercase tracking-[0.14em] transition-colors duration-500"
      :class="isActive ? 'text-foreground' : 'text-muted-foreground'"
    >
      <slot />
    </h2>
    <span
      class="relative h-0.5 flex-1 overflow-hidden bg-[linear-gradient(90deg,color-mix(in_srgb,var(--sp-main)_70%,transparent),transparent)] [mask-image:linear-gradient(90deg,#000_60%,transparent)]"
      aria-hidden="true"
    >
      <span class="absolute top-0 h-0.5 w-20 bg-[linear-gradient(90deg,transparent,var(--sp-accent))] [animation:waypoint-run_6s_linear_infinite]" />
    </span>
  </div>
</template>
