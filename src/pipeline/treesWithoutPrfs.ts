import type { Prf, Tree } from '../reading/fields.ts'
import { raiseFlag } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { flagUnrecognisedRating } from './ratings.ts'

/**
 * Gives each tree with no linked PRF one, so that it gets a row. Any feature was only described on
 * the tree itself, so the description is copied as it is and never read for details.
 */
export function addPrfsToTreesWithout(matchedTrees: MatchedTree[]): void {
  for (const { tree, prfs } of matchedTrees) if (prfs.length === 0) prfs.push(prfFromTree(tree))
}

const SEE_NOTES = 'See GLTA Notes'

function prfFromTree(tree: Tree): Prf {
  const prf: Prf = {
    linkedTreeId: tree.globalId,
    prfGlobalId: null,
    prfObjectId: null,
    dateRecorded: null,
    featureReference: 'a',
    description: SEE_NOTES,
    height: SEE_NOTES,
    orientation: SEE_NOTES,
    rating: tree.ownRating,
    hibernation: SEE_NOTES,
    location: SEE_NOTES,
    possibleToClimb: SEE_NOTES,
    evidence: SEE_NOTES,
    limitations: SEE_NOTES,
    notes: tree.description,
    rowNumber: tree.rowNumber,
    flags: [],
  }
  raiseFlag(prf, 'No linked PRF', "No linked PRF, so this row uses the tree's own rating and description")
  flagUnrecognisedRating(prf)
  return prf
}
