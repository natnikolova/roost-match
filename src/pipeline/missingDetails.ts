import { isMissing } from '../reading/readTable.ts'
import { raiseFlag } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'

/** Flags the details a report needs that weren't recorded. */
export function flagMissingDetails(matchedTrees: MatchedTree[]): void {
  for (const { tree, prfs } of matchedTrees) {
    if (isMissing(tree.species)) raiseFlag(tree, 'Tree species missing')
    if (isMissing(tree.dbh)) raiseFlag(tree, 'DBH missing')
    for (const prf of prfs) {
      if (isMissing(prf.description)) raiseFlag(prf, 'Feature description missing')
      if (isMissing(prf.height)) raiseFlag(prf, 'Feature height missing')
      if (isMissing(prf.orientation)) raiseFlag(prf, 'Feature orientation missing')
      if (isMissing(prf.rating)) raiseFlag(prf, 'Feature PRF missing')
    }
  }
}
