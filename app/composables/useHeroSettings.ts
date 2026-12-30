// Hero quality choice, saved in localStorage. 'off' shows the CSS poster only; 'auto' lets the
// frame-time probe pick (and only step down); the others pin a tier and skip the probe.
export type HeroQuality = 'off' | 'auto' | 'low' | 'medium' | 'high'

export const HERO_QUALITIES: { id: HeroQuality; label: string; hint: string }[] = [
  { id: 'off', label: 'Off', hint: 'Still frame, no rendering' },
  { id: 'auto', label: 'Auto', hint: 'Adapts to your device' },
  { id: 'low', label: 'Low', hint: 'Fewest particles, no bloom' },
  { id: 'medium', label: 'Medium', hint: 'Half the particles' },
  { id: 'high', label: 'High', hint: 'Full detail' },
]

const KEY = 'hero-quality'

export function useHeroSettings() {
  const quality = useState<HeroQuality>('hero-quality', () => 'auto')
  // false until the saved choice is read, so the hero never starts on the wrong setting.
  const ready = useState('hero-quality-ready', () => false)

  onMounted(() => {
    if (ready.value) return
    const saved = localStorage.getItem(KEY) as HeroQuality | null
    if (saved && HERO_QUALITIES.some((q) => q.id === saved)) quality.value = saved
    ready.value = true
  })

  function setQuality(q: HeroQuality) {
    quality.value = q
    localStorage.setItem(KEY, q)
  }

  return { quality, ready, setQuality }
}
