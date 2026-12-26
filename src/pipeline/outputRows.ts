import type { Prf, Tree } from '../reading/fields.ts'
import type { Cell } from '../reading/readTable.ts'
import { missingInformation } from './flags.ts'
import type { MatchedTree } from './matchPrfs.ts'
import { indicativeTreePrf } from './ratings.ts'

/** The columns of All GLTA, in order. */
export const OUTPUT_COLUMNS = [
  'Project',
  'Tree ID',
  'Proposed Tree ID',
  'OBJECTID',
  'Tree Species',
  'Tree Description',
  'DBH_cm',
  'Tree_safety_comment',
  'Indicative Tree PRF',
  'Feature Reference',
  'Feature Description',
  'Feature Height',
  'Feature Orientation',
  'Feature PRF',
  'GLTA Hibernation',
  'GLTA Feature Location',
  'GLTA Possible to Climb',
  'GLTA Evidence',
  'GLTA Limitations',
  'GLTA Notes',
  'X',
  'Y',
  'OSGR',
  'Missing information',
] as const

export type OutputColumn = (typeof OUTPUT_COLUMNS)[number]
export type OutputRow = Record<OutputColumn, Cell>

/** One row per PRF, with its tree's details repeated. */
export function toOutputRows(matchedTrees: MatchedTree[]): OutputRow[] {
  return matchedTrees.flatMap(({ tree, prfs }) => {
    const treeRating = indicativeTreePrf(prfs)
    return prfs.map((prf) => toOutputRow(tree, prf, treeRating))
  })
}

function toOutputRow(tree: Tree, prf: Prf, treeRating: Cell): OutputRow {
  return {
    'Project': tree.project,
    'Tree ID': null, // ticket 5
    'Proposed Tree ID': null, // ticket 4
    'OBJECTID': tree.objectId,
    'Tree Species': tree.species,
    'Tree Description': tree.description,
    'DBH_cm': tree.dbh,
    'Tree_safety_comment': tree.safetyComment,
    'Indicative Tree PRF': treeRating,
    'Feature Reference': prf.featureReference,
    'Feature Description': prf.description,
    'Feature Height': prf.height,
    'Feature Orientation': prf.orientation,
    'Feature PRF': prf.rating,
    'GLTA Hibernation': prf.hibernation,
    'GLTA Feature Location': prf.location,
    'GLTA Possible to Climb': prf.possibleToClimb,
    'GLTA Evidence': prf.evidence,
    'GLTA Limitations': prf.limitations,
    'GLTA Notes': prf.notes,
    'X': null, // ticket 3
    'Y': null, // ticket 3
    'OSGR': null, // ticket 3
    'Missing information': missingInformation(tree, prf),
  }
}
