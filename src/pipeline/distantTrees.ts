import type { Tree } from '../reading/fields.ts'
import { raiseFlag } from './flags.ts'
import { positionOf } from './positions.ts'

const FAR_AWAY_METRES = 50_000

/**
 * Flags trees so far from the rest that their position is probably a recording fault. The middle of
 * the project is the median easting and northing, which one faulty position can't drag away.
 */
export function flagDistantTrees(trees: Tree[]): void {
  const positions = trees.flatMap((tree) => positionOf(tree) ?? [])
  const middleEasting = median(positions.map(({ easting }) => easting))
  const middleNorthing = median(positions.map(({ northing }) => northing))

  for (const tree of trees) {
    const position = positionOf(tree)
    if (!position) continue
    const metres = Math.hypot(position.easting - middleEasting, position.northing - middleNorthing)
    if (metres <= FAR_AWAY_METRES) continue
    tree.farAway = true
    raiseFlag(tree, 'Possible recording fault: more than 50 km from the middle of the project')
  }
}

/** The middle number, or halfway between the middle two. */
function median(numbers: number[]): number {
  const sorted = numbers.toSorted((a, b) => a - b)
  const upper = sorted[Math.floor(sorted.length / 2)] ?? 0
  const lower = sorted[Math.ceil(sorted.length / 2) - 1] ?? 0
  return (lower + upper) / 2
}
