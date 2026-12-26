import { flagDistantTrees } from './pipeline/distantTrees.ts'
import { letterPrfs } from './pipeline/featureReferences.ts'
import { flagExcelErrors } from './pipeline/excelErrors.ts'
import { groupFlags, type FlagGroup } from './pipeline/flags.ts'
import { findRepeatedTrees, findUnlinkedPrfs, flagDoubtfulIds, matchPrfs } from './pipeline/matchPrfs.ts'
import { flagMissingDetails } from './pipeline/missingDetails.ts'
import { toOutputRows, type OutputRow } from './pipeline/outputRows.ts'
import { findPairInDegrees, locateTrees } from './pipeline/positions.ts'
import { describeProjects } from './pipeline/projects.ts'
import { proposeTreeIds } from './pipeline/proposedTreeIds.ts'
import { flagRatings } from './pipeline/ratings.ts'
import { inRowOrder } from './pipeline/rowOrder.ts'
import { settleTreeIds } from './pipeline/treeIds.ts'
import { summariseTrees, type TreeSummary } from './pipeline/treeSummaries.ts'
import { addPrfsToTreesWithout } from './pipeline/treesWithoutPrfs.ts'
import { coordinatePairsIn, headingsOf, type CoordinatePair } from './reading/coordinateColumns.ts'
import {
  describeRivals,
  prfColumnsToPick,
  treeColumnsToPick,
  type ColumnChoices,
  type ColumnsToPick,
  type FileKind,
} from './reading/columnsToPick.ts'
import {
  headingsNotFound,
  PRF_FIELDS,
  recogniseColumns,
  toRecords,
  TREE_FIELDS,
  type Prf,
  type RecognisedColumns,
  type Tree,
} from './reading/fields.ts'
import { openTable } from './reading/openTable.ts'
import { columnName, isMissing, UnusableFileError, type SourceFile, type Table } from './reading/readTable.ts'
import { capitalised, listOf, MOST_ROWS, rowsNumbered } from './wording.ts'

export interface SurveyFiles {
  trees: SourceFile
  prfs: SourceFile
}

export interface SurveyTotals {
  trees: number
  prfs: number
  /** PRFs left out because they match no tree. */
  unmatchedPrfs: number
  /** Trees that no PRF links to. Each one still has a row, made from the tree's own details. */
  treesWithoutPrfs: number
}

export interface FinishedSurvey {
  ok: true
  rows: OutputRow[]
  /** Every tree in the tree file, in the order of the rows. */
  trees: TreeSummary[]
  totals: SurveyTotals
  /** What Missing information says across all rows, grouped by type of flag. */
  flagGroups: FlagGroup[]
  /** What to know about the files as a whole, in plain sentences. */
  notices: string[]
  /** Columns of All GLTA that neither file has under any known heading. */
  columnsNotFound: string[]
  /** For each file, what can be picked by hand. Files with nothing to pick are left out. */
  columnsToPick: ColumnsToPick[]
}

/** Nothing can be exported until every error is fixed. */
export interface StoppedSurvey {
  ok: false
  /** Each one says what to fix. */
  errors: string[]
  /** As in `FinishedSurvey`. Empty when a file can't be read. */
  columnsToPick: ColumnsToPick[]
}

export type SurveyResult = FinishedSurvey | StoppedSurvey

/**
 * The app's one entry point for processing: two files in, the finished All GLTA rows out. `choices`
 * are for columns that weren't recognised, from the `columnsToPick` of an earlier result.
 */
export async function processSurvey(files: SurveyFiles, choices: ColumnChoices = {}): Promise<SurveyResult> {
  const [treeTable, prfTable] = await Promise.all([tryToRead(files.trees, 'trees'), tryToRead(files.prfs, 'prfs')])
  if (treeTable instanceof UnusableFileError || prfTable instanceof UnusableFileError)
    return {
      ok: false,
      errors: [treeTable, prfTable].flatMap((read) => (read instanceof Error ? read.message : [])),
      columnsToPick: [],
    }

  const recognised = {
    trees: recogniseColumns(treeTable, TREE_FIELDS),
    prfs: recogniseColumns(prfTable, PRF_FIELDS),
  }
  const pairRecognised = coordinatePairsIn(treeTable, recognised.trees.columns).length > 0
  // From what was recognised, whatever has been picked since, so that a pick can be corrected.
  const columnsToPick = [
    treeColumnsToPick(treeTable, recognised.trees, pairRecognised),
    prfColumnsToPick(prfTable, recognised.prfs),
  ].filter(({ fields }) => fields.length > 0)

  const { easting, northing } = choices.trees ?? {}
  const treeColumns = {
    ...recognised.trees.columns,
    ...choices.trees,
    // Picked as a pair, so a half that was recognised doesn't stand in for one that wasn't picked.
    ...(pairRecognised ? {} : { easting, northing }),
  }
  const prfColumns = { ...recognised.prfs.columns, ...choices.prfs }
  const coordinatePairs = coordinatePairsIn(treeTable, treeColumns)
  const stop = (errors: string[]): StoppedSurvey => ({ ok: false, errors, columnsToPick })

  const missingColumns: string[] = []
  if (treeColumns.globalId === undefined)
    missingColumns.push(
      `${treeTable.name} has no GlobalID column, which links trees to their PRFs. Choose the right column, or check this is the tree file. ${headingsFound(treeTable)}`,
    )
  if (coordinatePairs.length === 0)
    missingColumns.push(
      `${treeTable.name} has no pair of coordinate columns, which say where the trees are in British National Grid. Choose the right columns. ${headingsFound(treeTable)}`,
    )
  if (prfColumns.linkedTreeId === undefined)
    missingColumns.push(
      `${prfTable.name} has no GlobalIDLinkSite column, which links PRFs to their trees. Choose the right column, or check this is the PRF file. ${headingsFound(prfTable)}`,
    )
  if (missingColumns.length > 0) return stop(missingColumns)

  if (easting !== undefined && easting === northing)
    return stop([
      `The ${columnName(treeTable, easting)} column is chosen for both easting and northing. Choose a different column for one of them.`,
    ])

  const treeRows = toRecords(treeTable, TREE_FIELDS, treeColumns)
  const trees = treeRows.filter((row) => isTree(row, coordinatePairs))
  const notTrees = treeRows.filter((row) => !isTree(row, coordinatePairs))
  const prfs = toRecords(prfTable, PRF_FIELDS, prfColumns)

  const repeatedTrees = findRepeatedTrees(trees)
  const pickedId = choices.trees?.globalId
  if (repeatedTrees[0] && pickedId !== undefined)
    return stop([wrongIdColumnError(columnName(treeTable, pickedId), repeatedTrees[0])])
  if (repeatedTrees.length > 0)
    return stop(repeatedTrees.map((sameId) => repeatedTreeError(treeTable, sameId)))

  const pairInDegrees = findPairInDegrees(trees, coordinatePairs)
  if (pairInDegrees)
    return stop([
      `${treeTable.name}: the ${headingsOf(pairInDegrees)} columns look like latitude/longitude. British National Grid is needed, with positions in metres such as 400000, 300000. ${pairRecognised ? 'Export' : 'Choose other columns, or export'} the trees again in British National Grid.`,
    ])

  const { matchedTrees, unmatchedPrfs } = matchPrfs(trees, prfs)
  const notices = [
    ...treeTable.notices,
    ...prfTable.notices,
    ...describeRivals(treeTable, TREE_FIELDS, recognised.trees.rivals, choices.trees),
    ...describeRivals(prfTable, PRF_FIELDS, recognised.prfs.rivals, choices.prfs),
    ...describeSwitchedOff(treeTable, treeColumns, prfTable, prfColumns),
    ...describeRowsLeftOut(treeTable, notTrees),
    ...describeUnlinkedPrfs(prfTable, findUnlinkedPrfs(prfs)),
    ...describeProjects(trees, treeTable.name),
  ]

  const treesWithoutPrfs = matchedTrees.filter(({ prfs }) => prfs.length === 0).map(({ tree }) => tree)
  if (trees.length > 0 && treesWithoutPrfs.length === trees.length)
    notices.push(
      'No PRF matches any tree, so every row uses the tree’s own details. Check that both files are from the same project and in the right boxes.',
    )

  flagDoubtfulIds(trees, prfs)
  letterPrfs(matchedTrees)
  // These come before trees without PRFs get one, which copies its details from the tree.
  flagExcelErrors(matchedTrees)
  flagRatings(matchedTrees)
  addPrfsToTreesWithout(matchedTrees)

  notices.push(...settleTreeIds(trees, treeColumns.treeId !== undefined))

  notices.push(...locateTrees(trees, coordinatePairs))
  flagDistantTrees(trees)
  proposeTreeIds(trees)

  // Last, so that it checks the details as they will appear in the rows.
  flagMissingDetails(matchedTrees)

  // After everything that can change a Tree ID, a position or a Feature Reference, or add a row.
  const orderedTrees = inRowOrder(matchedTrees)

  // Without a Tree ID column, Tree IDs are TBC rather than blank, and a notice says so.
  const { treeId: _, ...fieldsLeftBlank } = TREE_FIELDS

  return {
    ok: true,
    rows: toOutputRows(orderedTrees),
    trees: summariseTrees(orderedTrees, treesWithoutPrfs),
    totals: {
      trees: trees.length,
      prfs: prfs.length,
      unmatchedPrfs: unmatchedPrfs.length,
      treesWithoutPrfs: treesWithoutPrfs.length,
    },
    flagGroups: groupFlags(orderedTrees),
    notices,
    columnsNotFound: [
      ...headingsNotFound(fieldsLeftBlank, treeColumns),
      ...headingsNotFound(PRF_FIELDS, prfColumns),
    ],
    columnsToPick,
  }
}

async function tryToRead(file: SourceFile, kind: FileKind): Promise<Table | UnusableFileError> {
  try {
    return await openTable(file, kind)
  } catch (error) {
    if (error instanceof UnusableFileError) return error
    throw error
  }
}

/** The columns that only checks and lettering need, so that nothing else shows they are missing. */
function describeSwitchedOff(
  treeTable: Table,
  { ownRating }: RecognisedColumns<typeof TREE_FIELDS>,
  prfTable: Table,
  { dateRecorded }: RecognisedColumns<typeof PRF_FIELDS>,
): string[] {
  const notices: string[] = []
  if (ownRating === undefined)
    notices.push(
      `${treeTable.name} has no column for the rating typed on the tree. So it isn’t compared with the PRFs’ ratings, and a tree with no linked PRF has no rating.`,
    )
  if (dateRecorded === undefined)
    notices.push(
      `${prfTable.name} has no column for the date recorded. So repeated Feature References are re-lettered in OBJECTID order, not by date.`,
    )
  return notices
}

/** Totals and notes below the trees have neither a GlobalID nor anything typed for a position. */
function isTree(row: Tree, coordinatePairs: CoordinatePair[]): boolean {
  const cells = [row.globalId, ...coordinatePairs.flatMap(({ across, up }) => [row[across], row[up]])]
  return !cells.every(isMissing)
}

function describeRowsLeftOut(table: Table, rows: Tree[]): string[] {
  if (rows.length === 0) return []
  const which = capitalised(rowsNumbered(rows.map(({ rowNumber }) => rowNumber), MOST_ROWS))
  const say = rows.length === 1 ? ['has', 'it is', 'a tree'] : ['have', 'they are', 'trees']
  return [
    `${which} of ${table.name} ${say[0]} no GlobalID and no coordinates, so ${say[1]} left out and not counted as ${say[2]}.`,
  ]
}

function describeUnlinkedPrfs(table: Table, prfs: Prf[]): string[] {
  if (prfs.length === 0) return []
  const rows = rowsNumbered(prfs.map(({ rowNumber }) => rowNumber), MOST_ROWS)
  const say = prfs.length === 1 ? 'PRF has no GlobalIDLinkSite, so it matches no tree and is' : 'PRFs have no GlobalIDLinkSite, so they match no tree and are'
  return [`${prfs.length} ${say} left out: ${rows} of ${table.name}.`]
}

function headingsFound(table: Table): string {
  return `Headings found: ${table.headings.filter((heading) => heading.trim() !== '').join(', ')}.`
}

function repeatedTreeError(table: Table, trees: Tree[]): string {
  const rows = listOf(trees.map((tree) => String(tree.rowNumber)))
  return `${table.name}: rows ${rows} have the same GlobalID (${trees[0]?.globalId}). Each tree needs its own GlobalID, so remove or correct the repeated tree.`
}

/** Said once, because a column that isn't a GlobalID can repeat every one of its values. */
function wrongIdColumnError(column: string, [first, second]: Tree[]): string {
  return `The ${column} column is chosen for GlobalID, but has the same value on more than one tree, such as rows ${first?.rowNumber} and ${second?.rowNumber} (${first?.globalId}). Each tree needs its own GlobalID, so choose a different column, or correct the repeated trees.`
}
