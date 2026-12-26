import type { Tree } from '../reading/fields.ts'
import type { Cell } from '../reading/readTable.ts'
import type { Position } from './gridReference.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { positionOf } from './positions.ts'
import { indicativeTreePrf, type Rating } from './ratings.ts'

/** One tree of the project, whether or not it has any rows, for showing where the trees are. */
export interface TreeSummary {
  objectId: Cell
  treeId: Cell
  proposedTreeId: string
  species: Cell
  /** Null when the tree has no usable position. */
  position: Position | null
  /** More than 50 km from the middle of the project, so probably a recording fault. */
  farAway: boolean
  /** Its Indicative Tree PRF, or null when none of its PRFs has a recognised rating. */
  rating: Rating | null
  /** How many PRFs link to the tree. */
  prfs: number
}

/** `withoutPrfs` are the trees whose only PRF was made up from the tree itself, to give it a row. */
export function summariseTrees(matchedTrees: MatchedTree[], withoutPrfs: Tree[]): TreeSummary[] {
  return matchedTrees.map(({ tree, prfs }) => ({
    objectId: tree.objectId,
    treeId: tree.treeId,
    proposedTreeId: tree.proposedTreeId ?? 'TBC',
    species: tree.species,
    position: positionOf(tree),
    farAway: tree.farAway ?? false,
    rating: indicativeTreePrf(prfs),
    prfs: withoutPrfs.includes(tree) ? 0 : prfs.length,
  }))
}
