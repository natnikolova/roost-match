interface Point {
  x: number
  y: number
}

const FRAMES = 40

/**
 * One bat's way out as keyframes: it squeezes through the hole, drops a little as bats do, then
 * loops across the screen and off the edge. No two flights are the same.
 */
export function flightPath(hole: Point, screen: { width: number; height: number }, bat: number): Keyframe[] {
  const vary = (spread: number) => (Math.random() - 0.5) * 2 * spread
  // Most head for the open sky to the left. Every third one goes over the top of the tree.
  const over = bat % 3 === 2
  const at = (across: number, down: number): Point => ({
    x: hole.x * across + vary(screen.width * 0.05),
    y: screen.height * down + vary(screen.height * 0.09),
  })
  const way: Point[] = [
    hole,
    { x: hole.x + vary(26) - 14, y: hole.y + 46 + vary(14) },
    ...(over
      ? [at(0.86, 0.62), at(0.7, 0.36), at(0.82, 0.16), at(0.95, -0.25)]
      : [at(0.84, 0.5), at(0.66, 0.24 + (bat % 2) * 0.3), at(0.46, 0.5), at(0.26, 0.22), { x: -140, y: screen.height * (0.1 + Math.random() * 0.4) }]),
  ]
  const size = 0.72 + Math.random() * 0.5
  // It grows as it squeezes out, then shrinks into the distance.
  return fly(way, (along) => size * (0.22 + 0.78 * Math.min(along / 0.16, 1)) * (1 - 0.35 * along))
}

/** One bat's way home: in from the left, a turn round the front of the tree, and into the hole. */
export function homewardPath(hole: Point, screen: { width: number; height: number }, bat: number): Keyframe[] {
  const vary = (spread: number) => (Math.random() - 0.5) * 2 * spread
  const way: Point[] = [
    { x: -140, y: screen.height * (0.12 + bat * 0.2) },
    { x: hole.x * 0.34, y: screen.height * (0.42 - bat * 0.14) + vary(30) },
    { x: hole.x * 0.72, y: screen.height * (0.2 + bat * 0.16) + vary(30) },
    { x: hole.x - 60 + vary(12), y: hole.y + 70 },
    { x: hole.x + (bat % 2 === 0 ? -8 : 8), y: hole.y + 12 },
  ]
  return fly(way, (along) => (0.6 + 0.25 * along) * (1 - 0.72 * Math.max((along - 0.84) / 0.16, 0)))
}

/** Keyframes for a bat that follows the way and always faces where it is going. */
function fly(way: Point[], scaleAt: (along: number) => number): Keyframe[] {
  let turned = 0
  return Array.from({ length: FRAMES + 1 }, (_, frame) => {
    const along = frame / FRAMES
    const here = pointAlong(way, along)
    const next = pointAlong(way, Math.min(along + 0.02, 1))
    const before = pointAlong(way, Math.max(along - 0.02, 0))
    // The bat is drawn flying up the page.
    const heading = (Math.atan2(next.y - before.y, next.x - before.x) * 180) / Math.PI + 90
    // The short way round, so that it never spins on the spot.
    turned += ((((heading - turned) % 360) + 540) % 360) - 180
    return {
      transform: `translate(${here.x.toFixed(1)}px, ${here.y.toFixed(1)}px) rotate(${turned.toFixed(1)}deg) scale(${scaleAt(along).toFixed(3)})`,
      opacity: 1,
    }
  })
}

/** A smooth curve through every point (Catmull-Rom). */
function pointAlong(points: Point[], along: number): Point {
  const place = Math.min(along * (points.length - 1), points.length - 1.0001)
  const index = Math.floor(place)
  const t = place - index
  const from = points[index]!
  const to = points[index + 1]!
  const before = points[index - 1] ?? from
  const after = points[index + 2] ?? to
  const mix = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
  return { x: mix(before.x, from.x, to.x, after.x), y: mix(before.y, from.y, to.y, after.y) }
}
