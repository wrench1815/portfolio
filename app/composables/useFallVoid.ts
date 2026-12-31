import { ScrollTrigger } from 'gsap/ScrollTrigger'

// The stretch between the hero and About, where the hero has faded and only the background is left:
// stars rush outward from the centre (the hyperspace shader from the theme switch), streak length follows
// the scroll speed and the stars' position follows the scroll position, so it reads as falling when you
// scroll and settles when you stop. No ticker callback: it draws from the scroll update, only inside its
// range, and the WebGL context is created when the fall-in is active and released when it is not.
export function useFallVoid(canvas: Ref<HTMLCanvasElement | undefined>, about: () => HTMLElement | null, active: Ref<boolean>) {
  const { $lenis } = useNuxtApp()
  let st: ScrollTrigger | undefined
  let release = () => {}

  const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }

  const teardown = () => {
    st?.kill()
    st = undefined
    release()
    release = () => {}
    if (canvas.value) canvas.value.style.display = 'none'
  }

  const build = async () => {
    teardown()
    const el = canvas.value
    const aboutEl = about()
    const fall = ScrollTrigger.getById('hero-fall')
    if (!active.value || !el || !aboutEl || !fall) return
    const [{ Renderer, Program, Mesh, Triangle }, { quadVertex }, { warpFragment }] = await Promise.all([
      import('ogl'),
      import('~/shaders/horizon'),
      import('~/shaders/warp-jump'),
    ])
    if (!active.value) return // switched off while the modules loaded
    const renderer = new Renderer({ canvas: el, webgl: 2, alpha: true, premultipliedAlpha: true, antialias: false, depth: false })
    if (!renderer.isWebgl2) return
    const gl = renderer.gl
    const u = {
      uRes: { value: [1, 1] },
      uOrigin: { value: [0, 0] },
      uTravel: { value: 0 },
      uDir: { value: 1 }, // stars rush outward, past the viewer
      uWarp: { value: 0 },
      uCover: { value: 0 },
      uFlash: { value: 0 },
    }
    const program = new Program(gl, { vertex: quadVertex, fragment: warpFragment, uniforms: u, depthTest: false, depthWrite: false })
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program, frustumCulled: false })
    renderer.setSize(1, 1)
    renderer.render({ scene: mesh }) // compile now, while nothing is on screen

    const fit = () => {
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      renderer.setSize(innerWidth, innerHeight)
      el.style.width = '100%'
      el.style.height = '100%'
      u.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
      u.uOrigin.value = [gl.drawingBufferWidth / 2, gl.drawingBufferHeight / 2]
    }
    let warp = 0
    st = ScrollTrigger.create({
      trigger: aboutEl,
      // From where the hero starts to fade until just before About reaches the top.
      start: () => fall.start + (fall.end - fall.start) * 0.7,
      end: 'top 15%',
      invalidateOnRefresh: true,
      onToggle: (self) => {
        el.style.display = self.isActive ? 'block' : 'none'
        if (self.isActive) fit()
      },
      onUpdate: (self) => {
        const t = self.progress
        const env = smooth(0, 0.2, t) * (1 - smooth(0.65, 1, t))
        el.style.opacity = String(env)
        const speed = Math.min(1, Math.abs($lenis.velocity) / 30)
        warp += (0.1 + 0.9 * speed - warp) * 0.3
        u.uWarp.value = warp
        u.uTravel.value = (self.scroll() - self.start) / 900
        renderer.render({ scene: mesh })
      },
    })
    const onResize = () => st?.isActive && fit()
    window.addEventListener('resize', onResize)
    release = () => {
      window.removeEventListener('resize', onResize)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }

  onMounted(() => watch(active, build, { immediate: true, flush: 'post' }))
  onBeforeUnmount(teardown)
}
