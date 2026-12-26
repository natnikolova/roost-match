import { between, gouge, repeatableNumbers, shape } from './drawing.ts'

/** The moon, a few days before full, shaded with the same gouge marks as the old tree. */

const RADIUS = 100
const random = repeatableNumbers(29)

/** A dark patch, or sea, with a soft uneven edge. */
function sea(x: number, y: number, across: number, down: number): string {
  return shape(
    Array.from({ length: 26 }, (_, index) => {
      const angle = (index / 26) * Math.PI * 2
      const out = 1 + Math.sin(angle * 3 + x) * 0.1 + Math.sin(angle * 5 + y) * 0.07
      return { x: x + Math.cos(angle) * across * out, y: y + Math.sin(angle) * down * out }
    }),
  )
}

const hatching: string[] = []
for (let y = -88; y <= 92; y += 7.5) {
  const edge = Math.sqrt(RADIUS * RADIUS - y * y)
  const start = edge * between(random, 0.42, 0.66) + Math.abs(y) * 0.12
  const line = Array.from({ length: 7 }, (_, step) => {
    const x = start + ((edge * 1.02 - start) * step) / 6
    return { x, y: y + (x / RADIUS) ** 2 * 7 }
  })
  hatching.push(gouge(line, between(random, 2, 3.6)))
}

export const moon = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">',
  `<circle r="${RADIUS}" fill="#f3e9c4"/>`,
  `<path fill="#ddd2a2" d="${[sea(-34, -34, 30, 23), sea(12, -44, 20, 15), sea(-48, 12, 19, 27), sea(22, -8, 17, 13), sea(-8, 46, 13, 9)].join('')}"/>`,
  `<path fill="#bdb584" d="${hatching.join('')}"/>`,
  '</svg>',
].join('\n')
