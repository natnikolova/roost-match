import type { Tree } from '../reading/fields.ts'
import type { Cell } from '../reading/readTable.ts'
import type { Position } from './gridReference.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { positionOf } from './positions.ts'
import { indicativeTreePrf } from './ratings.ts'

/** One tree of the project, whether or not it has any rows, for showing where the trees are. */
export interface TreeSummary {
  objectId: Cell
  proposedTreeId: string
  /** Null when the tree has no usable position. */
  position: Position | null
  /** Its Indicative Tree PRF. */
  rating: Cell
  /** How many PRFs link to the tree. */
  prfs: number
}

/** `withoutPrfs` are the trees whose only PRF was made up from the tree itself, to give it a row. */
export function summariseTrees(matchedTrees: MatchedTree[], withoutPrfs: Tree[]): TreeSummary[] {
  return matchedTrees.map(({ tree, prfs }) => ({
    objectId: tree.objectId,
    proposedTreeId: tree.proposedTreeId ?? 'TBC',
    position: positionOf(tree),
    rating: indicativeTreePrf(prfs),
    prfs: withoutPrfs.includes(tree) ? 0 : prfs.length,
  }))
}
