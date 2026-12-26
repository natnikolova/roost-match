import type { Point } from './view.ts'

export const LABEL_SIZE = 12
/** Generous for the letter T and digits at that size. */
const CHARACTER_WIDTH = 7.2
/** How far a label starts from the middle of its mark, and how much room a mark takes up. */
const GAP = 12
const MARK_RADIUS = 8

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/** The sides of a mark a label can go on, best first: -1 is left or above, 1 is right or below. */
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [-1, 1],
] as const

/**
 * Finds room for as many labels as fit without covering a mark or each other. Gives where the
 * middle of each label goes, from the middle of its mark, or null when there is no room for it.
 * Earlier labels get first choice.
 */
export function placeLabels(marks: (Point & { text: string })[]): (Point | null)[] {
  const taken = new TakenRoom()
  for (const { x, y } of marks) taken.add(boxAround(x, y, MARK_RADIUS, MARK_RADIUS))

  return marks.map(({ x, y, text }) => {
    const halfWidth = (text.length * CHARACTER_WIDTH) / 2
    const halfHeight = LABEL_SIZE / 2
    for (const [across, down] of SIDES) {
      const diagonal = across !== 0 && down !== 0
      const offset = {
        x: across * ((diagonal ? GAP - 4 : GAP) + halfWidth),
        y: down * ((diagonal ? GAP - 7 : GAP - 2) + halfHeight),
      }
      const box = boxAround(x + offset.x, y + offset.y, halfWidth, halfHeight)
      if (taken.overlaps(box, boxAround(x, y, MARK_RADIUS, MARK_RADIUS))) continue
      taken.add(box)
      return offset
    }
    return null
  })
}

function boxAround(x: number, y: number, halfWidth: number, halfHeight: number): Box {
  return { left: x - halfWidth, top: y - halfHeight, right: x + halfWidth, bottom: y + halfHeight }
}

/** The boxes already in use, kept by square so that only those nearby need checking. */
class TakenRoom {
  private readonly squares = new Map<string, Box[]>()

  add(box: Box): void {
    for (const square of squaresUnder(box)) {
      const boxes = this.squares.get(square)
      if (boxes) boxes.push(box)
      else this.squares.set(square, [box])
    }
  }

  /** `own` is the label's own mark. The label's place already clears it. */
  overlaps(box: Box, own: Box): boolean {
    return squaresUnder(box).some((square) =>
      this.squares.get(square)?.some(
        (other) =>
          box.left < other.right &&
          box.right > other.left &&
          box.top < other.bottom &&
          box.bottom > other.top &&
          !(other.left === own.left && other.top === own.top),
      ),
    )
  }
}

const SQUARE = 40

function squaresUnder({ left, top, right, bottom }: Box): string[] {
  const squares: string[] = []
  for (let column = Math.floor(left / SQUARE); column <= Math.floor(right / SQUARE); column++)
    for (let row = Math.floor(top / SQUARE); row <= Math.floor(bottom / SQUARE); row++)
      squares.push(`${column},${row}`)
  return squares
}
