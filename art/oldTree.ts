import { between, branches, gouge, repeatableNumbers, shape, stroke, type Point } from './drawing.ts'

/*
 * The old tree with the knot-hole. Its bark is cut like a wood engraving: the grain runs down the
 * trunk and parts around the hole. The moon is to its left, so the marks are brightest there.
 */

const HOLE = { x: 620, y: 300, across: 62, down: 80 }

const random = repeatableNumbers(1871)

/** Smooth steps between the given places down the trunk. */
function profile(...stops: [y: number, x: number][]): (y: number) => number {
  return (y) => {
    const next = stops.findIndex(([at]) => at >= y)
    if (next === 0) return stops[0]![1]
    if (next === -1) return stops.at(-1)![1]
    const [[fromY, fromX], [toY, toX]] = [stops[next - 1]!, stops[next]!]
    const along = (y - fromY) / (toY - fromY)
    return fromX + (toX - fromX) * along * along * (3 - 2 * along)
  }
}

const roughness = (y: number, seed: number) =>
  Math.sin(y / 23 + seed) * 3.2 + Math.sin(y / 9.1 + seed * 3) * 1.6 + Math.sin(y / 61 + seed * 7) * 5

const leftEdge = profile([-20, 520], [130, 505], [215, 462], [330, 450], [470, 482], [640, 480], [800, 452], [910, 392], [1000, 285])
const rightEdge = profile([-20, 742], [130, 748], [230, 778], [340, 792], [480, 762], [660, 764], [820, 792], [920, 850], [1000, 950])
const left = (y: number) => leftEdge(y) + roughness(y, 1)
const right = (y: number) => rightEdge(y) + roughness(y, 4)

function* downwards(from: number, to: number, step: number) {
  for (let y = from; y <= to; y += step) yield y
}

const trunk = shape([
  ...[...downwards(-20, 1015, 9)].map((y) => ({ x: left(y), y })),
  ...[...downwards(-20, 1015, 9)].reverse().map((y) => ({ x: right(y), y })),
])

/** A big limb: a line to follow, how thick it is where it leaves the trunk, and its smaller branches. */
function limb(line: Point[], thick: number, thin: number, twigs: [at: number, angle: number, length: number, width: number][]) {
  const smooth = smoothLine(line, 10)
  const width = (along: number) => thick * (1 - along) ** 1.2 + thin
  return {
    line: smooth,
    width,
    path: [
      stroke(smooth, (along) => width(along) + Math.sin(along * 40) * 2 * (1 - along)),
      ...twigs.map(([at, angle, length, twigWidth]) =>
        branches(random, { from: smooth[Math.round(at * (smooth.length - 1))] as Point, angle, length, width: twigWidth }),
      ),
    ].join(''),
  }
}

/** A curve through every point (Catmull-Rom). */
function smoothLine(points: Point[], steps: number): Point[] {
  const curve = points.slice(0, -1).flatMap((from, index) => {
    const to = points[index + 1] as Point
    const before = points[index - 1] ?? from
    const after = points[index + 2] ?? to
    return Array.from({ length: steps }, (_, step) => {
      const t = step / steps
      const mix = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
      return { x: mix(before.x, from.x, to.x, after.x), y: mix(before.y, from.y, to.y, after.y) }
    })
  })
  return [...curve, points.at(-1) as Point]
}

const UP = -Math.PI / 2
const limbs = [
  // The long one that reaches out towards the moon.
  limb(
    [{ x: 560, y: 260 }, { x: 492, y: 172 }, { x: 400, y: 128 }, { x: 300, y: 122 }, { x: 205, y: 84 }, { x: 118, y: 78 }],
    104, 9,
    [[0.42, UP + 0.3, 120, 21], [0.52, Math.PI - 0.35, 84, 12], [0.62, UP - 0.25, 105, 15], [0.74, Math.PI - 0.3, 62, 8], [0.84, UP - 0.1, 84, 9], [1, Math.PI + 0.35, 80, 9]],
  ),
  limb([{ x: 600, y: 200 }, { x: 570, y: 90 }, { x: 520, y: 10 }, { x: 490, y: -60 }], 96, 40, [[0.5, UP - 0.7, 110, 20]]),
  limb([{ x: 700, y: 220 }, { x: 722, y: 100 }, { x: 790, y: 20 }, { x: 850, y: -50 }], 100, 40, [[0.62, UP - 0.35, 90, 16]]),
  limb([{ x: 730, y: 250 }, { x: 820, y: 178 }, { x: 910, y: 160 }, { x: 1020, y: 110 }], 84, 26, [[0.6, 0.1, 80, 12], [0.75, UP + 0.2, 90, 14]]),
]

/** An old wound where a limb was lost, below the long one. */
const stub = shape([
  { x: 470, y: 352 }, { x: 428, y: 338 }, { x: 402, y: 318 }, { x: 396, y: 330 }, { x: 384, y: 326 }, { x: 390, y: 344 },
  { x: 380, y: 350 }, { x: 398, y: 362 }, { x: 430, y: 384 }, { x: 474, y: 418 },
])

/**
 * Where the grain that starts `x` from the middle of the hole has got to, `y` from the middle: it
 * flows around the hole as water would around a stone.
 */
function partedAround(x: number, y: number): number {
  const a = { x: HOLE.across + 15, y: HOLE.down + 16 }
  const target = Math.abs(x) / a.x
  const down = y / a.y
  let low = target
  let high = target + 1.2
  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2
    const flow = middle * (1 - 1 / Math.max(middle * middle + down * down, 1))
    if (flow < target) low = middle
    else high = middle
  }
  return Math.sign(x) * low * a.x
}

/** The bark, from the brightest marks to the dimmest. */
const marks: string[][] = [[], [], [], []]

function addMark(line: Point[], width: number, light: number) {
  const shade = light > 0.8 ? 0 : light > 0.56 ? 1 : light > 0.3 ? 2 : 3
  marks[shade]!.push(gouge(line, width))
}

for (let grain = 0; grain < 46; grain++) {
  const across = (grain + 0.5) / 46
  let y = between(random, 60, 180)
  while (y < 1010) {
    const length = between(random, 34, 128)
    const end = Math.min(y + length, 1020)
    const line: Point[] = []
    for (let at = y; at <= end; at += 12) {
      const from = left(at)
      const width = right(at) - from
      const straight = from + width * across + Math.sin(at / 31 + grain * 1.7) * 2.4 + Math.sin(at / 12 + grain) * 0.9
      const aside = straight - HOLE.x || 0.1
      const edge = aside < 0 ? HOLE.x - from : right(at) - HOLE.x
      // Parting less towards the edge of the trunk keeps the grain on it.
      const parted = (partedAround(aside, at - HOLE.y) - aside) * Math.max(1 - (aside / edge) ** 2, 0)
      line.push({ x: straight + parted * Math.exp(-(((at - HOLE.y) / 420) ** 2)), y: at })
    }
    const light = 1 - across * 1.02 + between(random, -0.16, 0.16)
    if (line.length > 3 && random() < 0.93) addMark(line, between(random, 1.6, 4.4) * (0.62 + light * 0.6), light)
    y = end + between(random, 5, 20)
  }
}

// The grain of the limbs, brightest along their upper sides.
for (const { line, width } of limbs)
  for (let grain = 0; grain < 8; grain++) {
    let at = between(random, 6, 12)
    while (at < line.length * 0.86) {
      const end = Math.min(at + between(random, 5, 13), line.length - 1)
      const marked = line.slice(Math.floor(at), Math.floor(end)).map((point, index, all) => {
        const before = all[index - 1] ?? point
        const after = all[index + 1] ?? point
        const distance = Math.hypot(after.x - before.x, after.y - before.y) || 1
        const aside = ((grain + 0.5) / 8 - 0.5) * width((at + index) / line.length) * 0.84
        const downwards = after.x < before.x ? -1 : 1
        return {
          x: point.x + ((-(after.y - before.y) / distance) * aside) * downwards,
          y: point.y + ((after.x - before.x) / distance) * aside * downwards,
        }
      })
      if (marked.length > 3) addMark(marked, between(random, 1.2, 3), 0.92 - (grain / 8) * 0.9)
      at = end + between(random, 1, 4)
    }
  }

/** The rolled edge that an old tree grows around a hole. */
const rim: string[][] = [[], [], [], []]
for (let ring = 0; ring < 4; ring++)
  for (let turn = between(random, 0, 0.5); turn < Math.PI * 2; ) {
    const end = turn + between(random, 0.35, 0.95)
    const line = Array.from({ length: 9 }, (_, step) => {
      const angle = turn + ((end - turn) * step) / 8
      const out = 3 + ring * 4.6 + Math.sin(angle * 5 + ring) * 1.2
      return {
        x: HOLE.x + Math.cos(angle) * (HOLE.across + out),
        y: HOLE.y + Math.sin(angle) * (HOLE.down + out),
      }
    })
    const middle = (turn + end) / 2
    // Moonlight from the upper left catches the lower right of the inner edge, and the upper left of the outer.
    const facing = Math.cos(middle - Math.PI * 1.2)
    const light = 0.55 + facing * (ring < 1 ? -0.4 : 0.42)
    const shade = light > 0.8 ? 0 : light > 0.56 ? 1 : light > 0.3 ? 2 : 3
    rim[shade]!.push(gouge(line, between(random, 2.2, 4)))
    turn = end + between(random, 0.05, 0.14)
  }

const BARK = '#0b2123'
const LIGHTS = ['#c3d2ae', '#7fa593', '#44756d', '#24504e']

const ellipse = (rx: number, ry: number, fill: string) =>
  `<ellipse cx="${HOLE.x}" cy="${HOLE.y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`

export const oldTree = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">',
  `<path fill="${BARK}" d="${limbs.map(({ path }) => path).join('')}"/>`,
  `<path fill="${BARK}" d="${stub}"/>`,
  `<path fill="${BARK}" d="${trunk}"/>`,
  ...marks.map((paths, shade) => `<path fill="${LIGHTS[shade]}" d="${paths.join('')}"/>`).reverse(),
  ellipse(HOLE.across + 19, HOLE.down + 19, BARK),
  ...rim.map((paths, shade) => `<path fill="${LIGHTS[shade]}" d="${paths.join('')}"/>`).reverse(),
  ellipse(HOLE.across, HOLE.down, '#040c0e'),
  '</svg>',
].join('\n')
