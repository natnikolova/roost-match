import type { Prf } from '../reading/fields.ts'
import { isMissing, type Cell } from '../reading/readTable.ts'
import { raiseFlag, type Flagged } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'

/**
 * The suitability ratings, highest first. An undecided PRF outranks PRF-M on purpose, so that a
 * tree with an unresolved feature shows as unresolved: see docs/adr/0002.
 */
export const RATINGS = ['FAR', 'PRF', 'PRF-M', 'PRF-I', 'NONE'] as const

export type Rating = (typeof RATINGS)[number]

/**
 * Flags ratings that can't be used, and trees whose own rating isn't the one their PRFs give.
 * Trees with no PRFs have nothing to compare.
 */
export function flagRatings(matchedTrees: MatchedTree[]): void {
  for (const { tree, prfs } of matchedTrees) {
    if (prfs.length === 0) continue
    const treeRating = indicativeTreePrf(prfs)
    if (treeRating === null) raiseFlag(tree, 'No recognised Feature PRF to rate the tree by')
    const agrees = treeRating !== null && toRating(tree.ownRating) === treeRating
    if (!isMissing(tree.ownRating) && !agrees)
      raiseFlagWithValue(tree, 'Rating typed on the tree differs', tree.ownRating)
    for (const prf of prfs) flagUnrecognisedRating(prf)
  }
}

export function flagUnrecognisedRating(prf: Prf): void {
  if (!isMissing(prf.rating) && toRating(prf.rating) === null)
    raiseFlagWithValue(prf, 'Feature PRF not recognised', prf.rating)
}

/** The rating of a whole tree: its highest-ranking Feature PRF. */
export function indicativeTreePrf(prfs: Prf[]): Rating | null {
  const ratings = prfs.map((prf) => toRating(prf.rating))
  return RATINGS.find((rating) => ratings.includes(rating)) ?? null
}

function raiseFlagWithValue(on: Flagged, type: string, value: Cell): void {
  raiseFlag(on, type, `${type}: "${String(value).trim()}"`)
}

/** Reads a rating regardless of case and stray spaces, or gives null if it isn't one. */
function toRating(cell: Cell): Rating | null {
  const text = String(cell ?? '').replace(/\s/g, '').toUpperCase()
  return RATINGS.find((rating) => rating === text) ?? null
}
