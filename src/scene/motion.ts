/** Whether the person has asked their device for less movement. Then nothing in the scene moves. */
export const prefersStillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches
