import { isMissing, type Cell } from '../reading/readTable.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { positionOf } from './positions.ts'
import { readTreeId } from './treeIds.ts'

/** Puts the trees, and the PRFs of each tree, in the order All GLTA has them. */
export function inRowOrder(matchedTrees: MatchedTree[]): MatchedTree[] {
  return matchedTrees
    .toSorted(compareTrees)
    .map(({ tree, prfs }) => ({
      tree,
      prfs: prfs.toSorted((a, b) => compareFeatureReferences(a.featureReference, b.featureReference)),
    }))
}

/** Trees with no usable position go last. Each line decides only between trees that are equal on the lines above it. */
function compareTrees(a: MatchedTree, b: MatchedTree): number {
  return (
    Number(positionOf(a.tree) === null) - Number(positionOf(b.tree) === null) ||
    treeNumber(a) - treeNumber(b) ||
    compareMissingLast(a.tree.objectId, b.tree.objectId)
  )
}

/** Feature References run a to z, then aa, ab and so on, so fewer letters come first. */
export function compareFeatureReferences(a: Cell, b: Cell): number {
  return (
    Number(isMissing(a)) - Number(isMissing(b)) ||
    lettersOf(a).length - lettersOf(b).length ||
    compareMissingLast(a, b)
  )
}

function lettersOf(featureReference: Cell): string {
  return /^\p{L}*/u.exec(String(featureReference ?? '').trim())?.[0] ?? ''
}

/** 0 for every tree when Tree IDs are TBC. */
function treeNumber({ tree }: MatchedTree): number {
  return readTreeId(tree.treeId)?.number ?? 0
}

/** Ignores case, and compares any digits as numbers: 9 before 10. */
const { compare } = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' })

export function compareMissingLast(a: Cell, b: Cell): number {
  if (isMissing(a) || isMissing(b)) return Number(isMissing(a)) - Number(isMissing(b))
  return compare(String(a).trim(), String(b).trim())
}
