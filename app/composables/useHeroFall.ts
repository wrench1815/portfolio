import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Fall-in: the hero pins for one extra viewport of scroll while the camera dives at the hole (the
// shader reads heroFall.p), the hero text blurs away and the whole hero fades out at the end, so
// About arrives on the plain page background. One scrubbed trigger on Lenis' scroll events, no
// ticker callback of its own. Built only while `active` (a live shader); torn down otherwise, which
// also unpins the hero.
export function useHeroFall(
  section: Ref<HTMLElement | undefined>,
  text: Ref<HTMLElement | undefined>,
  scene: Ref<HTMLElement | undefined>,
  active: Ref<boolean>,
) {
  let ctx: gsap.Context | undefined

  const teardown = () => {
    ctx?.revert()
    ctx = undefined
    heroFall.p = 0
    heroFall.sync?.()
  }

  const build = () => {
    const wasPinned = !!ctx
    teardown()
    if (!active.value || !section.value || !text.value || !scene.value) {
      // Unpinning moves everything below the hero up by the pin spacer; the reveal triggers still hold the
      // old positions and would leave the content in view hidden (Off or Still chosen while scrolled down).
      if (wasPinned) ScrollTrigger.refresh()
      return
    }
    ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        // Back at the top: drop the resting blur(0px), which would keep the text on a filter layer.
        onReverseComplete: () => { text.value!.style.filter = '' },
        scrollTrigger: {
          id: 'hero-fall',
          trigger: section.value,
          start: 'top top',
          end: () => `+=${innerHeight * 1.1}`,
          pin: true,
          refreshPriority: 1, // pins must measure before the reveals below them, whatever the creation order
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const was = heroFall.p
            heroFall.p = self.progress
            // Back at the top: a resting blur(0px) would keep the hero text on a stale filter layer in Chromium.
            if (self.progress < 0.001 && text.value!.style.filter) text.value!.style.filter = ''
            // The shader loop stops once the hero is invisible and restarts when it comes back.
            if ((was >= 1) !== (self.progress >= 1)) heroFall.sync?.()
          },
        },
      })
      // Text leaves first, then the scene fades out over the last quarter.
      tl.to(text.value!, { y: '-14svh', scale: 0.92, opacity: 0, filter: 'blur(14px)', duration: 0.35 }, 0)
      tl.to(scene.value!, { opacity: 0, duration: 0.25 }, 0.75)
    })
    ScrollTrigger.refresh()
  }

  onMounted(() => watch(active, build, { immediate: true, flush: 'post' }))
  onBeforeUnmount(teardown)
}
