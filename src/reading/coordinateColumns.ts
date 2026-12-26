import type { RecognisedColumns } from './fields.ts'
import type { Table } from './readTable.ts'

/** The headings that coordinates go by, best first. */
export const COORDINATE_FIELDS = {
  easting: ['Easting', 'Eastings', 'East', 'E'],
  northing: ['Northing', 'Northings', 'North', 'N'],
  x: headingsForAxis('X'),
  y: headingsForAxis('Y'),
}

function headingsForAxis(axis: 'X' | 'Y'): string[] {
  const words = ['coordinate', 'coordinates', 'coord', 'coords', 'cord', 'cords']
  return [axis, ...words.map((word) => `${axis} ${word}`), `POINT_${axis}`, `${axis} point`]
}

type CoordinateField = keyof typeof COORDINATE_FIELDS

/** Two columns of the tree file that together give a position. */
export interface CoordinatePair {
  across: CoordinateField
  up: CoordinateField
  /** Their headings in the file. */
  headings: [string, string]
}

/** The pairs with both columns in the file, best first: see docs/adr/0003. Their values are not checked. */
export function coordinatePairsIn(
  table: Table,
  columns: RecognisedColumns<typeof COORDINATE_FIELDS>,
): CoordinatePair[] {
  const pairs = [
    { across: 'easting', up: 'northing' },
    { across: 'x', up: 'y' },
  ] as const
  return pairs.flatMap((pair) => {
    const across = columns[pair.across]
    const up = columns[pair.up]
    if (across === undefined || up === undefined) return []
    const headingOf = (column: number) => (table.headings[column] ?? '').trim()
    return { ...pair, headings: [headingOf(across), headingOf(up)] }
  })
}

/** For naming a pair in a sentence: "X cord and Y cord". */
export function headingsOf({ headings }: CoordinatePair): string {
  return headings.join(' and ')
}
