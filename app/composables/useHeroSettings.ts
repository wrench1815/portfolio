// Hero settings, saved in localStorage. Quality: 'off' shows the CSS poster only; 'auto' lets the
// frame-time probe pick (and only step down); the others pin a tier and skip the probe.
export type HeroQuality = 'off' | 'auto' | 'low' | 'medium' | 'high'

export const HERO_QUALITIES: { id: HeroQuality; label: string; hint: string }[] = [
  { id: 'off', label: 'Off', hint: 'One still frame, no animation' },
  { id: 'auto', label: 'Auto', hint: 'Adapts to your device' },
  { id: 'low', label: 'Low', hint: 'Fewest particles, no bloom' },
  { id: 'medium', label: 'Medium', hint: 'Half the particles' },
  { id: 'high', label: 'High', hint: 'Full detail' },
]

interface HeroSettings {
  quality: HeroQuality
  hideText: boolean // fade the hero text out
  pull: boolean // text is pulled into the hole
}

const KEY = 'hero-settings'
const DEFAULTS: HeroSettings = { quality: 'auto', hideText: false, pull: false }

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
    } catch {
      // corrupt value: keep defaults
    }
    ready.value = true
  })

  function update(patch: Partial<HeroSettings>) {
    settings.value = { ...settings.value, ...patch }
    localStorage.setItem(KEY, JSON.stringify(settings.value))
  }

  return { settings, quality: computed(() => settings.value.quality), ready, update }
}
