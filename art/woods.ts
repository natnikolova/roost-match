import { between, branches, repeatableNumbers, shape, stroke, type Point } from './drawing.ts'

/*
 * The wood behind everything, in three layers that get darker as they get nearer: far crowns in
 * the mist, a middle row of oaks and Scots pines, and bare trees over bracken in front.
 */

const WIDTH = 2400
const HEIGHT = 760
const UP = -Math.PI / 2

const random = repeatableNumbers(1954)

interface Blob extends Point {
  radius: number
}

/** The top outline of many round clumps of leaves, down to the bottom of the picture. */
function skyline(blobs: Blob[], leafiness: number, step: number): string {
  const line: Point[] = []
  for (let x = -10; x <= WIDTH + 10; x += step) {
    const tops = blobs.flatMap((blob) => {
      const aside = Math.abs(x - blob.x) / blob.radius
      return aside < 1 ? [blob.y - Math.sqrt(1 - aside * aside) * blob.radius] : []
    })
    line.push({ x, y: Math.min(...tops, HEIGHT) + between(random, -leafiness, leafiness) })
  }
  return shape([{ x: -10, y: HEIGHT + 10 }, ...line, { x: WIDTH + 10, y: HEIGHT + 10 }])
}

/** A round clump of leaves with a ragged edge. */
function leaves({ x, y, radius }: Blob): string {
  const points = Math.max(Math.round(radius * 1.1), 14)
  return shape(
    Array.from({ length: points }, (_, index) => {
      const angle = (index / points) * Math.PI * 2
      const out = radius * (index % 2 === 0 ? between(random, 0.82, 0.95) : between(random, 0.98, 1.14))
      return { x: x + Math.cos(angle) * out, y: y + Math.sin(angle) * out * 0.86 }
    }),
  )
}

function crownsAlong(ground: (x: number) => number, spacing: number, low: number, high: number): Blob[] {
  const blobs: Blob[] = []
  for (let x = -40; x < WIDTH + 40; x += between(random, spacing * 0.6, spacing * 1.4)) {
    const height = between(random, low, high)
    const top = ground(x) - height
    blobs.push({ x, y: top + height * 0.32, radius: height * 0.36 })
    for (let clump = 0; clump < 5; clump++)
      blobs.push({
        x: x + between(random, -0.42, 0.42) * height,
        y: top + between(random, 0.35, 0.72) * height,
        radius: between(random, 0.16, 0.3) * height,
      })
    blobs.push({ x, y: ground(x) + 40, radius: spacing * 1.2 })
  }
  return blobs
}

/** An oak in leaf: a short trunk, open branches, and clumps of leaves with sky between them. */
function oak(x: number, ground: number, height: number): string {
  const trunk = stroke(
    [{ x, y: ground + 20 }, { x: x + height * 0.01, y: ground - height * 0.25 }, { x: x - height * 0.01, y: ground - height * 0.6 }],
    (along) => height * 0.085 * (1 - along * 0.6),
  )
  const spread = height * 0.5
  const clumps = Array.from({ length: 26 }, (_, index) => {
    const angle = Math.PI + (Math.PI * (index + 0.5)) / 26
    const out = between(random, 0.3, 1.04)
    return {
      x: x + Math.cos(angle) * spread * out,
      y: ground - height * 0.5 + Math.sin(angle) * height * 0.42 * out + between(random, -0.04, 0.1) * height,
      radius: height * between(random, 0.065, 0.125),
    }
  })
  const boughs = clumps
    .filter((_, index) => index % 2 === 0)
    .map((clump) =>
      stroke(
        [{ x, y: ground - height * 0.26 }, { x: (x + clump.x) / 2, y: (ground - height * 0.36 + clump.y) / 2 }, clump],
        (along) => height * 0.036 * (1 - along * 0.7),
      ),
    )
  return [trunk, ...boughs, ...clumps.map(leaves)].join('')
}

/** A Scots pine: a tall bare trunk with flat plates of needles near the top. */
function pine(x: number, ground: number, height: number): string {
  const lean = between(random, -0.06, 0.06) * height
  const at = (up: number) => ({ x: x + lean * up * up, y: ground - height * up })
  const trunk = stroke([{ x, y: ground + 20 }, at(0.35), at(0.7), at(0.97)], (along) => height * 0.036 * (1 - along * 0.6))
  const plates = [0.6, 0.7, 0.79, 0.87, 0.95].map((up, index) => {
    const side = index % 2 === 0 ? 1 : -1
    const from = at(up - 0.05)
    const reach = height * (0.17 - index * 0.022)
    const middle = { x: at(up).x + side * reach * 0.62, y: at(up).y }
    const points = 34
    const plate = shape(
      Array.from({ length: points }, (_, point) => {
        const angle = (point / points) * Math.PI * 2
        const out = between(random, 0.86, 1.12)
        return {
          x: middle.x + Math.cos(angle) * reach * out,
          y: middle.y + Math.sin(angle) * height * (Math.sin(angle) > 0 ? 0.022 : 0.05) * out,
        }
      }),
    )
    return stroke([from, middle], () => height * 0.012) + plate
  })
  return trunk + plates.join('')
}

/** Bracken and long grass along the bottom. */
function undergrowth(ground: (x: number) => number): string {
  const blades: string[] = []
  for (let x = -20; x < WIDTH + 20; x += between(random, 7, 15)) {
    const lean = between(random, -16, 16)
    const height = between(random, 14, 46)
    const from = { x, y: ground(x) + 14 }
    blades.push(
      stroke(
        [from, { x: x + lean * 0.4, y: from.y - height * 0.7 }, { x: x + lean * 1.3, y: from.y - height }],
        (along) => 4.5 * (1 - along) + 0.4,
      ),
    )
  }
  return blades.join('')
}

function groundShape(ground: (x: number) => number): string {
  const line: Point[] = []
  for (let x = -10; x <= WIDTH + 10; x += 40) line.push({ x, y: ground(x) })
  return shape([{ x: -10, y: HEIGHT + 10 }, ...line, { x: WIDTH + 10, y: HEIGHT + 10 }])
}

const farHills = (x: number) => 420 + Math.sin(x / 390) * 46 + Math.sin(x / 151 + 2) * 12
const farGround = (x: number) => 520 + Math.sin(x / 310 + 1) * 34
const middleGround = (x: number) => 640 + Math.sin(x / 270 + 4) * 18
const nearGround = (x: number) => 712 + Math.sin(x / 340 + 2.2) * 16

const layers: [colour: string, path: string][] = [
  ['#255a59', skyline(crownsAlong(farHills, 44, 34, 60), 1.4, 6)],
  ['#1d4b4d', skyline(crownsAlong(farGround, 82, 80, 140), 2.6, 5)],
  [
    '#14393d',
    [
      groundShape(middleGround),
      ...[70, 330, 505, 1010, 1240, 1720, 2010, 2290].map((x) => oak(x, middleGround(x) + 8, between(random, 190, 270))),
      ...[215, 262, 690, 748, 800, 1465, 1512, 1590, 1880, 2150].map((x) => pine(x, middleGround(x) + 8, between(random, 260, 370))),
    ].join(''),
  ],
  [
    '#0a2427',
    [
      groundShape(nearGround),
      undergrowth(nearGround),
      ...[-5, 430, 935, 1345, 1660, 2235].map((x) =>
        branches(
          random,
          { from: { x, y: nearGround(x) + 16 }, angle: UP + between(random, -0.1, 0.1), length: between(random, 190, 260), width: between(random, 20, 27) },
          0.06,
        ),
      ),
    ].join(''),
  ],
]

export const woods = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
  ...layers.map(([colour, path]) => `<path fill="${colour}" d="${path}"/>`),
  '</svg>',
].join('\n')
