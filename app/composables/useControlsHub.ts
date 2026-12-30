// Open state of the corner controls (ControlsHub): the theme toggle and the hero settings button stay
// tucked away until the hub button is pressed. Closed on first load, so SSR and hydration agree.
export const useControlsHub = () => useState('controls-hub-open', () => false)
