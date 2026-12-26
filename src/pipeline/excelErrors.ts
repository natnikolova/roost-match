import type { Prf, Tree } from '../reading/fields.ts'
import { isExcelError, type Cell } from '../reading/readTable.ts'
import { raiseFlag, type Flagged } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'
import type { OutputColumn } from './outputRows.ts'

/** Fields left out, such as the ratings and coordinates, are flagged where they are read. */
const TREE_CELLS: [keyof Tree, OutputColumn][] = [
  ['project', 'Project'],
  ['objectId', 'OBJECTID'],
  ['species', 'Tree Species'],
  ['description', 'Tree Description'],
  ['dbh', 'DBH_cm'],
  ['safetyComment', 'Tree_safety_comment'],
]
const PRF_CELLS: [keyof Prf, OutputColumn][] = [
  ['description', 'Feature Description'],
  ['height', 'Feature Height'],
  ['orientation', 'Feature Orientation'],
  ['hibernation', 'GLTA Hibernation'],
  ['location', 'GLTA Feature Location'],
  ['possibleToClimb', 'GLTA Possible to Climb'],
  ['evidence', 'GLTA Evidence'],
  ['limitations', 'GLTA Limitations'],
  ['notes', 'GLTA Notes'],
]

/** Flags cells that hold an Excel error instead of a value. The error is kept as it is. */
export function flagExcelErrors(matchedTrees: MatchedTree[]): void {
  for (const { tree, prfs } of matchedTrees) {
    for (const [field, column] of TREE_CELLS) flagError(tree, column, tree[field] as Cell)
    for (const prf of prfs)
      for (const [field, column] of PRF_CELLS) flagError(prf, column, prf[field] as Cell)
  }
}

function flagError(on: Flagged, column: OutputColumn, cell: Cell): void {
  if (isExcelError(cell)) raiseFlag(on, 'Excel error in a cell', `Excel error in ${column}: ${String(cell).trim()}`)
}
