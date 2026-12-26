/** What the drawings are made from: hand-cut looking strokes, and numbers that repeat every time. */

export interface Point {
  x: number
  y: number
}

/** Gives the same numbers from 0 to 1 every time, so that the drawings never change by accident. */
export function repeatableNumbers(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

export const between = (random: () => number, low: number, high: number) => low + random() * (high - low)

const short = (number: number) => String(Math.round(number * 10) / 10).replace(/^(-?)0\./, '$1.')

/**
 * A closed shape through the points, always drawn clockwise: overlapping shapes in one path would
 * otherwise cut holes in each other. Steps are relative, which keeps the file small.
 */
export function shape(points: Point[]): string {
  const area = points.reduce((sum, { x, y }, index) => {
    const next = points[(index + 1) % points.length] as Point
    return sum + x * next.y - next.x * y
  }, 0)
  let last = { x: 0, y: 0 }
  const steps = (area < 0 ? points.toReversed() : points).map(({ x, y }, index) => {
    // Measured from where rounding left the last point, so that errors don't add up.
    const step = { x: Math.round((x - last.x) * 10) / 10, y: Math.round((y - last.y) * 10) / 10 }
    last = { x: last.x + step.x, y: last.y + step.y }
    return `${index === 0 ? 'M' : 'l'}${short(step.x)} ${short(step.y)}`
  })
  return `${steps.join('')}z`
}

/** A stroke along a line, as wide at each point as `width` says (0 at the start, 1 at the end). */
export function stroke(line: Point[], width: (along: number) => number): string {
  const sides = line.map((point, index) => {
    const before = line[index - 1] ?? point
    const after = line[index + 1] ?? point
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1
    const half = width(index / (line.length - 1)) / 2
    const across = { x: (-(after.y - before.y) / length) * half, y: ((after.x - before.x) / length) * half }
    return [
      { x: point.x + across.x, y: point.y + across.y },
      { x: point.x - across.x, y: point.y - across.y },
    ] as const
  })
  return shape([...sides.map(([left]) => left), ...sides.map(([, right]) => right).reverse()])
}

/** The mark of a gouge: pointed at both ends and widest just before the middle. */
export const gouge = (line: Point[], widest: number) =>
  stroke(line, (along) => widest * Math.sin(Math.PI * along ** 0.85) ** 0.8)

interface Branch {
  from: Point
  /** In radians, with 0 to the right and minus a quarter turn straight up. */
  angle: number
  length: number
  width: number
}

/** A branch with everything that grows from it, each piece thinner and more crooked than the last. */
export function branches(random: () => number, { from, angle, length, width }: Branch, lift = 0.05): string {
  const pieces = 6
  const line = [from]
  let heading = angle
  for (let piece = 0; piece < pieces; piece++) {
    const last = line[piece] as Point
    heading += between(random, -0.24, 0.24)
    // Drawn towards the light.
    heading += (-Math.PI / 2 - heading) * lift
    line.push({
      x: last.x + (Math.cos(heading) * length) / pieces,
      y: last.y + (Math.sin(heading) * length) / pieces,
    })
  }
  const ownStroke = stroke(line, (along) => width * (1 - along * 0.62))
  if (width < 1.9 || length < 10) return ownStroke

  const side = random() < 0.5 ? 1 : -1
  const grown = [2, 3, 4, 5].map((piece, index) =>
    branches(
      random,
      {
        from: line[piece] as Point,
        angle: angle + side * (index % 2 === 0 ? 1 : -1) * between(random, 0.45, 1.05),
        length: length * between(random, 0.42, 0.68),
        width: width * (1 - (piece / pieces) * 0.62) * between(random, 0.45, 0.62),
      },
      lift,
    ),
  )
  const end = branches(
    random,
    { from: line[pieces] as Point, angle: heading, length: length * 0.6, width: width * 0.38 },
    lift,
  )
  return [ownStroke, ...grown, end].join('')
}
