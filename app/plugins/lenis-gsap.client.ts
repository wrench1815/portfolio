import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default defineNuxtPlugin((nuxtApp) => {
  gsap.registerPlugin(ScrollTrigger)

  // One smooth-scroll engine only. Lenis has no loop of its own (autoRaf off):
  // GSAP's ticker drives it so ScrollTrigger and scrolling stay in sync.
  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.08,
    smoothWheel: true,
    anchors: true,
  })

  lenis.on('scroll', ScrollTrigger.update)

  const raf = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  // Route change: start at the top, then re-measure triggers for the new page.
  // The first page:finish is the initial load; resetting then would undo an early scroll.
  let initialLoad = true
  nuxtApp.hook('page:finish', () => {
    if (!initialLoad) lenis.scrollTo(0, { immediate: true, force: true })
    initialLoad = false
    ScrollTrigger.refresh()
  })

  // Dev HMR: stop the old instance so two loops never run together.
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    })
  }

  return { provide: { lenis } }
})
