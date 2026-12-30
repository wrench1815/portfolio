// True on phones and tablets: touch is the primary input. Touch-screen laptops stay false (their primary
// pointer is a mouse). Capability, not a device guess. Client only; read it when needed, not once.
export const isTouch = () => matchMedia('(pointer: coarse)').matches
