import type { Prf, Tree } from '../reading/fields.ts'
import { isMissing } from '../reading/readTable.ts'
import type { FlagType } from './flagTypes.ts'
import type { MatchedTree } from './matchPrfs.ts'

/** Something the user should know about a tree or a PRF: what is missing, or what was changed. */
export interface Flag {
  /** What flags of the same kind are grouped under on screen. */
  type: FlagType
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
export function raiseFlag(on: Flagged, type: FlagType, text: string = type): void {
  on.flags.push({ type, text })
}

/** What Missing information says for one row, or null when there is nothing to say. */
export function missingInformation(tree: Tree, prf: Prf): string | null {
  return rowFlags(tree, prf).map(({ text }) => text).join('; ') || null
}

/** All flags of one type, for the summary on screen. */
export interface FlagGroup {
  type: FlagType
  /** How many rows of All GLTA have the flag. */
  rows: number
  /** The trees those rows belong to, in the order of the rows. */
  trees: FlaggedTree[]
}

/** What a flagged tree can be looked up by. */
export interface FlaggedTree {
  proposedTreeId: string
  treeId: string
  /** Null when the tree file doesn't give one. */
  objectId: string | null
  /** Its row in the tree file. */
  rowNumber: number
}

/** Groups the flags on the finished rows by type, in the order they first appear. */
export function groupFlags(matchedTrees: MatchedTree[]): FlagGroup[] {
  const groups = new Map<FlagType, FlagGroup>()
  for (const { tree, prfs } of matchedTrees) {
    const typesByRow = prfs.map((prf) => new Set(rowFlags(tree, prf).map(({ type }) => type)))
    for (const type of new Set(typesByRow.flatMap((types) => [...types]))) {
      const group = groups.get(type) ?? { type, rows: 0, trees: [] }
      group.rows += typesByRow.filter((types) => types.has(type)).length
      group.trees.push(flaggedTree(tree))
      groups.set(type, group)
    }
  }
  return [...groups.values()]
}

function rowFlags(tree: Tree, prf: Prf): Flag[] {
  return [...tree.flags, ...prf.flags]
}

function flaggedTree(tree: Tree): FlaggedTree {
  return {
    proposedTreeId: tree.proposedTreeId ?? 'TBC',
    treeId: String(tree.treeId),
    objectId: isMissing(tree.objectId) ? null : String(tree.objectId).trim(),
    rowNumber: tree.rowNumber,
  }
}
