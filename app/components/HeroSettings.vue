<script setup lang="ts">
import { RiArrowDownSLine, RiCheckLine, RiEqualizerFill } from '@remixicon/vue'
import { onClickOutside, useEventListener } from '@vueuse/core'

// Floating settings button, top right. Hero quality and text options.
const { settings, update } = useHeroSettings()
const toggles = [
  { key: 'hideText', label: 'Hide text', hint: 'Just the black hole' },
  { key: 'pull', label: 'Pull text in', hint: 'The hole swallows it' },
] as const

const open = ref(false)
// The button is tucked away until the corner hub is opened; collapsing the hub closes the panel too.
const hub = useControlsHub()
watch(hub, (h) => { if (!h) open.value = false })
// Tilt only makes sense on a touch device; decided after mount so SSR and hydration agree.
const touch = ref(false)
onMounted(() => (touch.value = isTouch()))
// "Fixed quality" accordion: starts open when a fixed tier is the saved choice.
const fixedOpen = ref(false)
const fixedActive = computed(() => HERO_FIXED.find((q) => q.id === settings.value.quality))
watch(() => settings.value.quality, (q) => { if (HERO_FIXED.some((f) => f.id === q)) fixedOpen.value = true }, { immediate: true })
// "Hero text" accordion: starts open when a text option is already on.
const textActive = computed(() => toggles.filter((t) => settings.value[t.key]).map((t) => t.label).join(', '))
const textOpen = ref(false)
watch(textActive, (a) => { if (a) textOpen.value = true }, { immediate: true })
// "Theme animation" accordion: starts open when the saved choice is not the default.
const animOpen = ref(false)
const animActive = computed(() => THEME_ANIMS.find((a) => a.id === settings.value.themeAnim)!)
watch(() => settings.value.themeAnim, (a) => { if (a !== 'jump') animOpen.value = true }, { immediate: true })
function pickAnim(id: ThemeAnim) {
  update({ themeAnim: id })
  if (id !== 'instant') resetThemeWipeSlow()
}
const root = ref<HTMLElement>()
onClickOutside(root, () => (open.value = false))
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape') open.value = false
})
</script>

<template>
  <div
    ref="root"
    data-hub
    :inert="!hub"
    class="fixed right-4 top-[8rem] z-50 transition duration-300 ease-out"
    :class="hub ? '' : 'pointer-events-none -translate-y-28 scale-50 opacity-0'"
    :style="hub ? { transitionDelay: '70ms' } : {}"
  >
    <button
      type="button"
      aria-label="Settings"
      :aria-expanded="open"
      class="grid size-11 place-items-center rounded-full border border-border bg-background/60 backdrop-blur-md transition-colors hover:text-foreground"
      :class="open ? 'text-foreground' : 'text-muted-foreground'"
      @click="open = !open"
    >
      <RiEqualizerFill class="size-5 transition-transform duration-300" :class="open ? 'rotate-90' : ''" />
    </button>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-x-1 scale-95 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-x-1 scale-95 opacity-0"
    >
      <!-- Opens to the left of the button, top aligned with it (the button sits third in the corner column). -->
      <div
        v-if="open"
        role="dialog"
        aria-label="Settings"
        class="absolute right-full top-0 mr-3 w-64 origin-top-right rounded-2xl border border-border bg-background/80 backdrop-blur-md"
      >
        <!-- Scroll area is inset from the rounded shell so the bar stays clear of the corners. -->
        <div
          data-lenis-prevent
          class="settings-scroll my-3 mr-1.5 max-h-[calc(100dvh-15.75rem)] md:max-h-[calc(100dvh-10.75rem)] overflow-y-auto overscroll-contain pl-2 pr-1"
        >
        <p class="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Black hole quality</p>
        <ul role="radiogroup" aria-label="Black hole quality">
          <li v-for="q in HERO_MODES" :key="q.id">
            <button
              type="button"
              role="radio"
              :aria-checked="settings.quality === q.id"
              class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
              :class="settings.quality === q.id ? 'bg-card' : ''"
              @click="update({ quality: q.id })"
            >
              <span>
                <span class="block text-sm font-semibold">{{ q.label }}</span>
                <span class="block text-xs text-muted-foreground">{{ q.hint }}</span>
              </span>
              <RiCheckLine v-if="settings.quality === q.id" class="size-4 shrink-0 text-[var(--sp-tertiary)]" />
            </button>
          </li>
          <li>
            <button
              type="button"
              :aria-expanded="fixedOpen"
              class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
              :class="fixedActive ? 'bg-card' : ''"
              @click="fixedOpen = !fixedOpen"
            >
              <span>
                <span class="block text-sm font-semibold">Fixed quality</span>
                <span class="block text-xs text-muted-foreground">{{ fixedActive ? fixedActive.label : 'Pick a tier yourself' }}</span>
              </span>
              <RiArrowDownSLine class="size-4 shrink-0 text-muted-foreground transition-transform duration-200" :class="fixedOpen ? 'rotate-180' : ''" />
            </button>
            <div class="grid transition-[grid-template-rows] duration-200" :class="fixedOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'">
              <ul class="overflow-hidden pl-3" :inert="!fixedOpen">
                <li v-for="q in HERO_FIXED" :key="q.id">
                  <button
                    type="button"
                    role="radio"
                    :aria-checked="settings.quality === q.id"
                    class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
                    :class="settings.quality === q.id ? 'bg-card' : ''"
                    @click="update({ quality: q.id })"
                  >
                    <span>
                      <span class="block text-sm font-semibold">{{ q.label }}</span>
                      <span class="block text-xs text-muted-foreground">{{ q.hint }}</span>
                    </span>
                    <RiCheckLine v-if="settings.quality === q.id" class="size-4 shrink-0 text-[var(--sp-tertiary)]" />
                  </button>
                </li>
              </ul>
            </div>
          </li>
        </ul>

        <template v-if="touch">
          <p class="mt-1 border-t border-border px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Motion</p>
          <button
            type="button"
            role="switch"
            :aria-checked="settings.tilt"
            class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
            @click="update({ tilt: !settings.tilt })"
          >
            <span>
              <span class="block text-sm font-semibold">Tilt to look</span>
              <span class="block text-xs text-muted-foreground">Move your phone to look around</span>
            </span>
            <span class="relative h-5 w-9 shrink-0 rounded-full border border-border transition-colors" :class="settings.tilt ? 'bg-[var(--sp-tertiary)]' : 'bg-card'">
              <span class="absolute left-0.5 top-0.5 size-3.5 rounded-full bg-foreground transition-transform" :class="settings.tilt ? 'translate-x-4' : ''" />
            </span>
          </button>
        </template>

        <div class="mt-1 border-t border-border pt-1">
          <button
            type="button"
            :aria-expanded="textOpen"
            class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
            @click="textOpen = !textOpen"
          >
            <span>
              <span class="block text-sm font-semibold">Hero text</span>
              <span class="block text-xs text-muted-foreground">{{ textActive || 'Hide or pull in' }}</span>
            </span>
            <RiArrowDownSLine class="size-4 shrink-0 text-muted-foreground transition-transform duration-200" :class="textOpen ? 'rotate-180' : ''" />
          </button>
          <div class="grid transition-[grid-template-rows] duration-200" :class="textOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'">
            <ul class="overflow-hidden" :inert="!textOpen">
              <li v-for="t in toggles" :key="t.key">
                <button
                  type="button"
                  role="switch"
                  :aria-checked="settings[t.key]"
                  class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
                  @click="update({ [t.key]: !settings[t.key] })"
                >
                  <span>
                    <span class="block text-sm font-semibold">{{ t.label }}</span>
                    <span class="block text-xs text-muted-foreground">{{ t.hint }}</span>
                  </span>
                  <span
                    class="relative h-5 w-9 shrink-0 rounded-full border border-border transition-colors"
                    :class="settings[t.key] ? 'bg-[var(--sp-tertiary)]' : 'bg-card'"
                  >
                    <span
                      class="absolute left-0.5 top-0.5 size-3.5 rounded-full bg-foreground transition-transform"
                      :class="settings[t.key] ? 'translate-x-4' : ''"
                    />
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <!-- Not on touch devices: the theme switch is always instant there. -->
        <div v-if="!touch" class="mt-1 border-t border-border pt-1">
          <button
            type="button"
            :aria-expanded="animOpen"
            class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
            @click="animOpen = !animOpen"
          >
            <span>
              <span class="block text-sm font-semibold">Theme animation</span>
              <span class="block text-xs text-muted-foreground">{{ animActive.label }}</span>
            </span>
            <RiArrowDownSLine class="size-4 shrink-0 text-muted-foreground transition-transform duration-200" :class="animOpen ? 'rotate-180' : ''" />
          </button>
          <div class="grid transition-[grid-template-rows] duration-200" :class="animOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'">
            <ul role="radiogroup" aria-label="Theme animation" class="overflow-hidden" :inert="!animOpen">
              <li v-for="a in THEME_ANIMS" :key="a.id">
                <button
                  type="button"
                  role="radio"
                  :aria-checked="settings.themeAnim === a.id"
                  class="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-card"
                  :class="settings.themeAnim === a.id ? 'bg-card' : ''"
                  @click="pickAnim(a.id)"
                >
                  <span>
                    <span class="block text-sm font-semibold">{{ a.label }}</span>
                    <span class="block text-xs text-muted-foreground">{{ a.hint }}</span>
                  </span>
                  <RiCheckLine v-if="settings.themeAnim === a.id" class="size-4 shrink-0 text-[var(--sp-tertiary)]" />
                </button>
              </li>
            </ul>
          </div>
        </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* Plain thin scrollbar, one colour. */
.settings-scroll {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--sp-accent) 60%, transparent) transparent;
}
</style>
