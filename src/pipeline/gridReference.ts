/** A British National Grid position, in metres. */
export interface Position {
  easting: number
  northing: number
}

/** The National Grid is a rectangle of 100 km squares, 7 across and 13 up. */
export function isOnNationalGrid({ easting, northing }: Position): boolean {
  return easting >= 0 && easting < 700_000 && northing >= 0 && northing < 1_300_000
}

/** The letters of a 5 × 5 block of squares, row by row from its north-west corner. There is no I. */
const LETTERS = 'ABCDEFGHJKLMNOPQRSTUVWXYZ'

/**
 * The OS grid reference of a position on the National Grid: two letters and ten digits.
 *
 * It names the 1 m square the position is in, by that square's south-west corner. So decimals are
 * cut off, never rounded up, which would name the next square.
 */
export function toGridReference({ easting, northing }: Position): string {
  // The first letter is a 500 km square, counted from 1,000 km west and 500 km south of the origin.
  const column = Math.floor(easting / 100_000) + 10
  const row = Math.floor(northing / 100_000) + 5
  const letters = letterAt(Math.floor(column / 5), Math.floor(row / 5)) + letterAt(column % 5, row % 5)
  return letters + metresIntoSquare(easting) + metresIntoSquare(northing)
}

function letterAt(column: number, rowFromSouth: number): string {
  return LETTERS.charAt((4 - rowFromSouth) * 5 + column)
}

function metresIntoSquare(metres: number): string {
  return String(Math.floor(metres) % 100_000).padStart(5, '0')
}
