import { isMissing, readNumber, type Cell } from '../reading/readTable.ts'
import { raiseFlag, type Flagged } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { isDate } from './recordedDates.ts'

/** Flags the details a report needs that weren't recorded, or that can't be right. */
export function flagMissingDetails(matchedTrees: MatchedTree[]): void {
  for (const { tree, prfs } of matchedTrees) {
    if (isMissing(tree.species)) raiseFlag(tree, 'Tree species missing')
    if (isMissing(tree.dbh)) raiseFlag(tree, 'DBH missing')
    if (readNumber(tree.dbh) === 0) raiseFlag(tree, 'DBH is 0')
    flagBelowZero(tree, 'DBH', tree.dbh)
    flagDate(tree, 'DBH', tree.dbh)
    for (const prf of prfs) {
      if (isMissing(prf.description)) raiseFlag(prf, 'Feature description missing')
      if (isMissing(prf.height)) raiseFlag(prf, 'Feature height missing')
      flagBelowZero(prf, 'Feature height', prf.height)
      flagDate(prf, 'Feature height', prf.height)
      if (isMissing(prf.orientation)) raiseFlag(prf, 'Feature orientation missing')
      if (isMissing(prf.rating)) raiseFlag(prf, 'Feature PRF missing')
    }
  }
}

function flagBelowZero(on: Flagged, what: 'DBH' | 'Feature height', cell: Cell): void {
  if ((readNumber(cell) ?? 0) >= 0) return
  const type = `${what} is below 0` as const
  raiseFlag(on, type, `${type}: ${String(cell).trim()}`)
}

function flagDate(on: Flagged, what: 'DBH' | 'Feature height', cell: Cell): void {
  if (!isDate(cell)) return
  const type = `${what} is a date` as const
  raiseFlag(on, type, `${type} (${cell}): Excel probably changed a range such as 2-3 into a date`)
}
