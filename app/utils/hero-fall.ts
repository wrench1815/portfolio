// Scroll fall-in state shared between index.vue (owns the ScrollTrigger) and HorizonHero (reads it
// every frame). `p` is 0 at the top and 1 once the hero has fully faded out. `sync` is set by the
// hero so the trigger can restart or stop its render loop when `p` reaches 1.
export const heroFall: { p: number; sync?: () => void } = { p: 0 }
