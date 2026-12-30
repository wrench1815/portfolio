// Scroll fall-in state shared between index.vue (owns the ScrollTrigger) and HorizonHero (reads it
// every frame). `p` is 0 at the top and 1 once the hero has fully faded out. `sync` is set by the
// hero so the trigger can restart or stop its render loop when `p` reaches 1.
// From this progress the hero is fully faded: its render loop can stop. About reaches the top of the
// screen at about 0.9 (the pin has no spacing, see useHeroFall), so the fade is done just before.
export const HERO_FALL_DONE = 0.86

export const heroFall: { p: number; sync?: () => void } = { p: 0 }
