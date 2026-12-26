import type { Prf, Tree } from '../reading/fields.ts'
import { isExcelError, isMissing, type Cell } from '../reading/readTable.ts'
import { rowsNumbered } from '../wording.ts'
import { raiseFlag } from './flags.ts'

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

/** Flags trees without a GlobalID, and PRFs that seem to be in the file twice. Both are kept. */
export function flagDoubtfulIds(trees: Tree[], prfs: Prf[]): void {
  for (const tree of trees)
    if (comparableId(tree.globalId) === null) {
      const missing = isMissing(tree.globalId)
      raiseFlag(
        tree,
        'GlobalID missing',
        `GlobalID ${missing ? 'missing' : `is an Excel error (${String(tree.globalId).trim()})`}, so no PRF can be matched to this tree`,
      )
    }

  const byId = Map.groupBy(prfs, (prf) => comparableId(prf.prfGlobalId))
  byId.delete(null)
  for (const sameId of byId.values()) {
    if (sameId.length === 1) continue
    for (const prf of sameId) {
      const others = sameId.filter((other) => other !== prf).map(({ rowNumber }) => rowNumber)
      raiseFlag(
        prf,
        'Possible duplicate PRF',
        `Possible duplicate: same PRF GlobalID as ${rowsNumbered(others)} of the PRF file`,
      )
    }
  }
}

/** PRFs that don't say which tree they belong to, unlike ones that belong to a tree elsewhere. */
export function findUnlinkedPrfs(prfs: Prf[]): Prf[] {
  return prfs.filter((prf) => comparableId(prf.linkedTreeId) === null)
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
