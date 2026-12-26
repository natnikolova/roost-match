import type { Prf, Tree } from '../reading/fields.ts'
import { isMissing } from '../reading/readTable.ts'
import type { MatchedTree } from './matchPrfs.ts'

/** Something the user should know about a tree or a PRF: what is missing, or what was changed. */
export interface Flag {
  /** What flags of the same kind are grouped under on screen. */
  type: string
  /** What it says in the row's Missing information. */
  text: string
}

/** Trees and PRFs both carry flags. A tree's flags show on all of its rows. */
export interface Flagged {
  flags: Flag[]
}

/**
 * Raises a flag on a whole tree or on one PRF. It then shows in Missing information and in the
 * summary on screen. Give `text` when the row should say more than the type, such as an old value.
 */
export function raiseFlag(on: Flagged, type: string, text = type): void {
  on.flags.push({ type, text })
}

/** What Missing information says for one row, or null when there is nothing to say. */
export function missingInformation(tree: Tree, prf: Prf): string | null {
  return rowFlags(tree, prf).map(({ text }) => text).join('; ') || null
}

/** All flags of one type, for the summary on screen. */
export interface FlagGroup {
  type: string
  /** How many rows of All GLTA have the flag. */
  rows: number
  /** The OBJECTIDs of the trees those rows belong to. */
  trees: string[]
}

/** Groups the flags on the finished rows by type, in the order they first appear. */
export function groupFlags(matchedTrees: MatchedTree[]): FlagGroup[] {
  const groups = new Map<string, FlagGroup>()
  for (const { tree, prfs } of matchedTrees) {
    const typesByRow = prfs.map((prf) => new Set(rowFlags(tree, prf).map(({ type }) => type)))
    for (const type of new Set(typesByRow.flatMap((types) => [...types]))) {
      const group = groups.get(type) ?? { type, rows: 0, trees: [] }
      group.rows += typesByRow.filter((types) => types.has(type)).length
      group.trees.push(treeName(tree))
      groups.set(type, group)
    }
  }
  return [...groups.values()]
}

function rowFlags(tree: Tree, prf: Prf): Flag[] {
  return [...tree.flags, ...prf.flags]
}

function treeName(tree: Tree): string {
  return isMissing(tree.objectId)
    ? `no OBJECTID (row ${tree.rowNumber} of the tree file)`
    : String(tree.objectId)
}
