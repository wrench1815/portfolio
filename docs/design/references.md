# Component and effect references

Sites to browse for animated components and effects. Checked 2026-12-30: each URL answered HTTP 200. Licences and component counts below come from the sites' own pages or from nxui's comparison page, and are not verified.

Use: the `inspira-ui` skill covers fetching from Inspira UI and nxui. Take one component at a time, only when a section needs it.

## Vue/Nuxt sources (usable directly)

| Site | Notes |
|---|---|
| [nxui](https://nxui.geoql.in) | About 388 components, MIT. Files are served as JSON at `/r/<name>.json`. Includes a Paper Shaders category and theme switches (`Squish Switch`, `Lamp Switch`). Small one-person project. |
| [Inspira UI](https://inspira-ui.com) | About 155 components, MIT. Source on GitHub `unovue/inspira-ui`; the docs site is unreliable. No theme toggle. |
| [Vue Bits](https://vue-bits.dev) | About 200 components, Vue port of React Bits. Licence reported as MIT plus Commons Clause (per nxui's comparison page): check before copying. |

## React sources (design reference only)

Porting to Vue is real work; do it only for a standout.

| Site | Good for |
|---|---|
| [React Bits](https://reactbits.dev) | Origin of most Vue collections. Text effects, WebGL backgrounds. |
| [Aceternity UI](https://ui.aceternity.com) | Hero sections, spotlight and beam effects, 3D cards. |
| [Magic UI](https://magicui.design) | Marquees, animated beams, shine borders. |
| [Motion Primitives](https://motion-primitives.com) | Small, restrained motion components. |
| [21st.dev](https://21st.dev/community/components/explore/shader-animation) | Community aggregator with many shader components. Quality varies by author; not a source to copy from blindly. |

## Shaders

[Paper Design shaders](https://www.mintlify.com/paper-design/shaders/shaders/overview): GLSL effects (mesh gradient, noise and others). nxui ships a Paper Shaders category, so copy through nxui rather than adding the package. `paper.design/shaders` returned 404 on the check date.

## Not verified

Cuicui and the Codrops/CodePen collections blocked or did not answer the check.
