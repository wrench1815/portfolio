import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Scroll-spy on GSAP's ScrollTrigger (shares the Lenis ticker, no second observer system).
// Rebuilt after every page load: the layout (and this composable) outlives route changes.
// Ids missing from the current page are skipped, so other pages simply have no active item.
export function useActiveSection(ids: string[]) {
  // Shared state (not a local ref): SectionLabel reads it too, so the waypoint nodes follow the nav pill.
  const activeId = useState<string>('active-section', () => '')
  let triggers: ScrollTrigger[] = []

  function build() {
    triggers.forEach((t) => t.kill())
    activeId.value = ''
    // Ranges are back to back, so two toggle in the same update: the lowest active section wins, in any order.
    const pick = () => {
      const t = [...triggers].reverse().find((s) => s.isActive)
      if (t) activeId.value = (t.trigger as HTMLElement).id
    }
    triggers = ids.flatMap((id, i) => {
      const el = document.getElementById(id)
      if (!el) return []
      // A section starts at mid-screen, but the last one may never get there (the page ends first), so its
      // start is clamped to the max scroll. An early fixed start would overlap the section before it.
      const t = ScrollTrigger.create({
        trigger: el,
        start:
          i === ids.length - 1
            ? () => Math.min(el.getBoundingClientRect().top + window.scrollY - innerHeight / 2, ScrollTrigger.maxScroll(window) - 2)
            : 'top 50%',
        end: 'bottom 50%',
        onToggle: pick,
      })
      return t
    })
    pick()
  }

  const nuxtApp = useNuxtApp()
  onMounted(() => {
    build()
    nuxtApp.hook('page:finish', build)
  })
  onBeforeUnmount(() => triggers.forEach((t) => t.kill()))

  return activeId
}
