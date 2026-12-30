import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Scroll-spy on GSAP's ScrollTrigger (shares the Lenis ticker, no second observer system).
// Rebuilt after every page load: the layout (and this composable) outlives route changes.
// Ids missing from the current page are skipped, so other pages simply have no active item.
export function useActiveSection(ids: string[]) {
  const activeId = ref('')
  let triggers: ScrollTrigger[] = []

  function build() {
    triggers.forEach((t) => t.kill())
    activeId.value = ''
    triggers = ids.flatMap((id, i) => {
      const el = document.getElementById(id)
      if (!el) return []
      // The last section can never reach mid-screen (the page ends first), so it triggers earlier.
      const t = ScrollTrigger.create({
        trigger: el,
        start: i === ids.length - 1 ? 'top 75%' : 'top 50%',
        end: 'bottom 50%',
        onToggle: (self) => {
          if (self.isActive) activeId.value = id
        },
      })
      if (t.isActive) activeId.value = id
      return t
    })
  }

  const nuxtApp = useNuxtApp()
  onMounted(() => {
    build()
    nuxtApp.hook('page:finish', build)
  })
  onBeforeUnmount(() => triggers.forEach((t) => t.kill()))

  return activeId
}
