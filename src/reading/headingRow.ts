import { coordinatePairsIn } from './coordinateColumns.ts'
import type { FileKind } from './columnsToPick.ts'
import { comparableHeading, matchHeadings, PRF_FIELDS, TREE_FIELDS } from './fields.ts'
import { isEmpty, type TableRow } from './readTable.ts'

/** How far down to look for the headings. Titles and notes above them take a few rows at most. */
const ROWS_TO_SEARCH = 20

/**
 * Finds the row that has the headings, which can be below a title. Where no row has every needed
 * heading, it's the row with the most known ones or, failing that, the first with several columns.
 */
export function findHeadingRow(rows: TableRow[], kind: FileKind): TableRow | undefined {
  const candidates = rows.slice(0, ROWS_TO_SEARCH)
  const known = candidates.map((row) => countKnown(row, kind))
  const mostKnown = Math.max(...known)
  return (
    candidates.find((row) => hasNeededHeadings(row, kind)) ??
    (mostKnown >= 2 ? candidates[known.indexOf(mostKnown)] : undefined) ??
    candidates.find(({ cells }) => cells.filter((cell) => !isEmpty(cell)).length >= 2) ??
    candidates[0]
  )
}

/** Whether these headings are enough to match trees and PRFs without picking any column by hand. */
export function hasNeededHeadings(row: TableRow, kind: FileKind): boolean {
  const headings = headingsIn(row)
  if (kind === 'prfs') return matchHeadings(headings, PRF_FIELDS).linkedTreeId !== undefined
  const columns = matchHeadings(headings, TREE_FIELDS)
  return columns.globalId !== undefined && coordinatePairsIn({ headings }, columns).length > 0
}

/** Leaves out single letters, because E and N can also be the orientation of a feature. */
export function countKnown(row: TableRow, kind: FileKind): number {
  const headings = headingsIn(row).map((heading) =>
    comparableHeading(heading).length > 1 ? heading : '',
  )
  return Object.keys(matchHeadings(headings, kind === 'trees' ? TREE_FIELDS : PRF_FIELDS)).length
}

export function headingsIn({ cells }: TableRow): string[] {
  return cells.map((heading) => String(heading ?? ''))
}
