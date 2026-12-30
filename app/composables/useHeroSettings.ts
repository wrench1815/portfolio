// Hero settings, saved in localStorage. Quality, lightest first: 'off' is the CSS poster (no WebGL);
// 'still' renders one shader frame and stops; 'auto' lets the frame-time probe pick (and only step
// down through the tiers, then to still, then to off); low/medium/high pin a tier and skip the probe.
export type HeroQuality = 'off' | 'still' | 'auto' | 'low' | 'medium' | 'high'

export const HERO_MODES: { id: HeroQuality; label: string; hint: string }[] = [
  { id: 'off', label: 'Off', hint: 'Light illustration, no rendering' },
  { id: 'still', label: 'Still', hint: 'One rendered frame, no animation' },
  { id: 'auto', label: 'Auto', hint: 'Adapts to your device' },
]

// Shown inside the "Fixed quality" accordion.
export const HERO_FIXED: { id: HeroQuality; label: string; hint: string }[] = [
  { id: 'low', label: 'Low', hint: 'Fewest particles, no bloom' },
  { id: 'medium', label: 'Medium', hint: 'Half the particles' },
  { id: 'high', label: 'High', hint: 'Full detail' },
]

export const HERO_QUALITIES = [...HERO_MODES, ...HERO_FIXED]

// How the light/dark switch animates. 'jump' is utils/toggle-theme.ts, 'ring' is the squiggly wipe in
// utils/toggle-theme-classic.ts, 'instant' is no animation. Touch devices always switch instantly.
export type ThemeAnim = 'jump' | 'ring' | 'instant'

export const THEME_ANIMS: { id: ThemeAnim; label: string; hint: string }[] = [
  { id: 'jump', label: 'Hyperspace jump', hint: 'Stars streak into the toggle' },
  { id: 'ring', label: 'Ring wipe', hint: 'A glowing ring sweeps across' },
  { id: 'instant', label: 'Instant', hint: 'No animation' },
]

interface HeroSettings {
  quality: HeroQuality
  hideText: boolean // fade the hero text out
  pull: boolean // text is pulled into the hole
  tilt: boolean // touch devices: the gyroscope replaces the cursor
  themeAnim: ThemeAnim // how the light/dark switch animates (not hero related, but saved with these)
}

const KEY = 'hero-settings'
const DEFAULTS: HeroSettings = { quality: 'auto', hideText: false, pull: false, tilt: true, themeAnim: 'jump' }

export function useHeroSettings() {
  const settings = useState<HeroSettings>('hero-settings', () => ({ ...DEFAULTS }))
  // false until the saved settings are read, so the hero never starts on the wrong quality.
  const ready = useState('hero-settings-ready', () => false)

  onMounted(() => {
    if (ready.value) return
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}')
      if (HERO_QUALITIES.some((q) => q.id === saved.quality)) settings.value.quality = saved.quality
      settings.value.hideText = saved.hideText === true
      settings.value.pull = saved.pull === true
      settings.value.tilt = saved.tilt !== false
      if (THEME_ANIMS.some((a) => a.id === saved.themeAnim)) settings.value.themeAnim = saved.themeAnim
      // Phones and tablets start on Instant (the animations can stutter there) but can opt in.
      else if (isTouch()) settings.value.themeAnim = 'instant'
    } catch {
      // corrupt value: keep defaults
    }
    ready.value = true
  })

  function update(patch: Partial<HeroSettings>) {
    settings.value = { ...settings.value, ...patch }
    try {
      localStorage.setItem(KEY, JSON.stringify(settings.value))
    } catch {
      // storage blocked (private mode): the setting still applies for this visit
    }
  }

  return { settings, quality: computed(() => settings.value.quality), ready, update }
}
