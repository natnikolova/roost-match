import type { Tree } from '../reading/fields.ts'
import { isMissing, type Cell } from '../reading/readTable.ts'
import { positionOf } from './positions.ts'

/**
 * Labels the trees T01, T02… from north to south, with west to east deciding between equals. Trees
 * with no usable position are TBC and use up no number.
 */
export function proposeTreeIds(trees: Tree[]): void {
  for (const tree of trees) tree.proposedTreeId = 'TBC'

  const located = trees.flatMap((tree) => {
    const position = positionOf(tree)
    return position ? { tree, position } : []
  })
  located.sort(
    (a, b) =>
      b.position.northing - a.position.northing ||
      a.position.easting - b.position.easting ||
      compareMissingLast(a.tree.objectId, b.tree.objectId) ||
      // Unique, so trees that are equal in all else don't depend on the order of the file.
      compareMissingLast(a.tree.globalId, b.tree.globalId),
  )
  for (const [index, { tree }] of located.entries())
    tree.proposedTreeId = `T${String(index + 1).padStart(2, '0')}`
}

/** Compares any digits as numbers: 9 before 10. */
const { compare } = new Intl.Collator('en-GB', { numeric: true })

function compareMissingLast(a: Cell, b: Cell): number {
  if (isMissing(a) || isMissing(b)) return Number(isMissing(a)) - Number(isMissing(b))
  return compare(String(a).trim(), String(b).trim())
}
