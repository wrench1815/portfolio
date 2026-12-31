import { gsap } from 'gsap'

// Section reveals. Everything is visible in the markup; the hidden start state is added here, on the
// client, by gsap.from, so a failed script or trigger never leaves content hidden. `data-reveal`
// blurs and rises a block each time it enters; `data-reveal="words"` does it word by word (headings).
// Triggers live in one gsap.context, reverted on unmount, so a route change leaves nothing behind.
export function useReveals(root: Ref<HTMLElement | undefined>) {
  let ctx: gsap.Context | undefined
  const restore: (() => void)[] = []

  onMounted(() => {
    if (!root.value) return
    ctx = gsap.context(() => {
      root.value!.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        // Replays each time the element enters, from either side; resets once fully out of view.
        const trigger = { trigger: el, start: 'top 88%', toggleActions: 'play reset play reset' }
        if (el.dataset.reveal === 'fill') {
          // Scroll fill: words start dim and light up in order as the block crosses the screen (scrubbed).
          const original = el.textContent ?? ''
          restore.push(() => (el.textContent = original))
          const words = original.trim().split(/\s+/)
          el.textContent = ''
          const spans = words.map((w, i) => {
            const s = document.createElement('span')
            s.textContent = w
            el.append(s, i < words.length - 1 ? ' ' : '')
            return s
          })
          gsap.fromTo(
            spans,
            { opacity: 0.2 },
            {
              opacity: 1, ease: 'none', stagger: 0.12,
              scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: 0.6 },
            },
          )
        } else if (el.dataset.reveal === 'words') {
          const original = el.textContent ?? ''
          restore.push(() => (el.textContent = original))
          const words = original.trim().split(/\s+/)
          el.textContent = ''
          const spans = words.map((w, i) => {
            const s = document.createElement('span')
            s.textContent = w
            s.style.display = 'inline-block'
            el.append(s, i < words.length - 1 ? ' ' : '')
            return s
          })
          gsap.from(spans, {
            autoAlpha: 0, y: 28, filter: 'blur(12px)', duration: 0.9, ease: 'power3.out', stagger: 0.07,
            clearProps: 'all', scrollTrigger: trigger,
          })
        } else {
          gsap.from(el, {
            autoAlpha: 0, y: 40, filter: 'blur(10px)', duration: 1, ease: 'power3.out',
            delay: Number(el.dataset.delay ?? 0), clearProps: 'all', scrollTrigger: trigger,
          })
        }
      })
    }, root.value)
  })

  onBeforeUnmount(() => {
    ctx?.revert() // kills the triggers and clears inline styles
    restore.forEach((fn) => fn())
  })
}
