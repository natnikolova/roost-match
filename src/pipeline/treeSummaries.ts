import type { Cell } from '../reading/readTable.ts'
import type { Position } from './gridReference.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { positionOf } from './positions.ts'

/** One tree of the project, whether or not it has any rows, for showing where the trees are. */
export interface TreeSummary {
  objectId: Cell
  proposedTreeId: string
  /** Null when the tree has no usable position. */
  position: Position | null
  /** How many PRFs link to the tree. */
  prfs: number
}

export function summariseTrees(matchedTrees: MatchedTree[]): TreeSummary[] {
  return matchedTrees.map(({ tree, prfs }) => ({
    objectId: tree.objectId,
    proposedTreeId: tree.proposedTreeId ?? 'TBC',
    position: positionOf(tree),
    prfs: prfs.length,
  }))
}
