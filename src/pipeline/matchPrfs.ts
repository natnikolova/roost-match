import type { Prf, Tree } from '../reading/fields.ts'
import { isExcelError, isMissing, type Cell } from '../reading/readTable.ts'

export interface MatchedTree {
  tree: Tree
  prfs: Prf[]
}

export interface Matching {
  matchedTrees: MatchedTree[]
  unmatchedPrfs: Prf[]
}

/** Joins PRFs to their trees, keeping both in file order. */
export function matchPrfs(trees: Tree[], prfs: Prf[]): Matching {
  const matchedTrees = trees.map((tree): MatchedTree => ({ tree, prfs: [] }))
  const byId = new Map(matchedTrees.map((matched) => [comparableId(matched.tree.globalId), matched]))
  const unmatchedPrfs: Prf[] = []
  for (const prf of prfs) {
    const id = comparableId(prf.linkedTreeId)
    const matched = id === null ? undefined : byId.get(id)
    if (matched) matched.prfs.push(prf)
    else unmatchedPrfs.push(prf)
  }
  return { matchedTrees, unmatchedPrfs }
}

/** Trees that share a GlobalID, grouped by it. Their PRFs could belong to any of them. */
export function findRepeatedTrees(trees: Tree[]): Tree[][] {
  const byId = Map.groupBy(trees, (tree) => comparableId(tree.globalId))
  byId.delete(null)
  return [...byId.values()].filter((sameId) => sameId.length > 1)
}

/**
 * GIS tools write the same GlobalID in either case, with or without braces.
 * A missing ID, or an Excel error instead of one, is null, so that it never equals another.
 */
function comparableId(id: Cell): string | null {
  const text = String(id ?? '')
    .replace(/[{}]/g, '')
    .trim()
    .toLowerCase()
  return isMissing(text) || isExcelError(text) ? null : text
}
