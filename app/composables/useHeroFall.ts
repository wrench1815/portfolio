import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Fall-in: the hero pins for one extra viewport of scroll while the camera dives at the hole (the
// shader reads heroFall.p), the hero text blurs away and the whole hero fades out at the end, so
// About arrives on the plain page background. One scrubbed trigger on Lenis' scroll events, no
// ticker callback of its own. Built only while `active`; torn down otherwise, which also unpins the
// hero. With `poster` (the CSS poster is what is showing: quality Off, or the shader gave up) the same
// dive is done with a CSS scale on the scene instead of the shader.
export function useHeroFall(
  section: Ref<HTMLElement | undefined>,
  text: Ref<HTMLElement | undefined>,
  scene: Ref<HTMLElement | undefined>,
  active: Ref<boolean>,
  poster: Ref<boolean>,
) {
  let ctx: gsap.Context | undefined

  const teardown = () => {
    ctx?.revert()
    if (scene.value) scene.value.style.visibility = ''
    ctx = undefined
    heroFall.p = 0
    heroFall.sync?.()
  }

  const build = () => {
    teardown()
    if (!active.value || !section.value || !text.value || !scene.value) return
    ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        // Back at the top: drop the resting blur(0px), which would keep the text on a filter layer.
        onReverseComplete: () => { text.value!.style.filter = '' },
        scrollTrigger: {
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
            // Layers only while diving: a resting `filter: blur(0)` or `will-change` on the hero leaves its
            // per-letter layers stale after scrolling back (letters went missing in Chromium).
            const diving = self.progress > 0.001 && self.progress < 0.999
            const wc = diving && poster.value ? 'transform' : ''
            if (scene.value!.style.willChange !== wc) scene.value!.style.willChange = wc
            // In the empty stretch after the fade nothing is painted: no 4x poster layers kept alive, no spinning rings.
            const vis = self.progress >= 0.999 ? 'hidden' : ''
            if (scene.value!.style.visibility !== vis) scene.value!.style.visibility = vis
            if (self.progress < 0.001 && text.value!.style.filter) text.value!.style.filter = ''
            // The shader loop stops once the hero is invisible and restarts when it comes back.
            if ((was >= 1) !== (self.progress >= 1)) heroFall.sync?.()
          },
        },
      })
      // Text leaves first, then the scene fades out over the last quarter.
      tl.to(text.value!, { y: '-14svh', scale: 0.92, opacity: 0, filter: 'blur(14px)', duration: 0.35 }, 0)
      if (poster.value) {
        // Scale about the hole, and slide the hole to the middle of the screen as it grows.
        const hole = () => {
          const r = scene.value!.getBoundingClientRect()
          const cs = getComputedStyle(scene.value!)
          return [(parseFloat(cs.getPropertyValue('--hole-x')) / 100) * r.width, (parseFloat(cs.getPropertyValue('--hole-y')) / 100) * r.height]
        }
        // While diving the scene is its own layer (see onUpdate): otherwise every scale step re-rasterises
        // the gradients and rings.
        gsap.set(scene.value!, { transformOrigin: () => hole().map((v) => `${v}px`).join(' ') })
        tl.to(scene.value!, { scale: 4.2, x: () => innerWidth / 2 - hole()[0], y: () => innerHeight / 2 - hole()[1], ease: 'power2.in', duration: 1 }, 0)
      }
      tl.to(scene.value!, { opacity: 0, duration: 0.25 }, 0.75)
    })
    ScrollTrigger.refresh()
  }

  onMounted(() => watch([active, poster], build, { immediate: true, flush: 'post' }))
  onBeforeUnmount(teardown)
}
