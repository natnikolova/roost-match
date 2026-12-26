import { flagDistantTrees } from './pipeline/distantTrees.ts'
import { groupFlags, type FlagGroup } from './pipeline/flags.ts'
import { findRepeatedTrees, matchPrfs } from './pipeline/matchPrfs.ts'
import { flagMissingDetails } from './pipeline/missingDetails.ts'
import { toOutputRows, type OutputRow } from './pipeline/outputRows.ts'
import { findPairInDegrees, locateTrees, unlocatedLast } from './pipeline/positions.ts'
import { proposeTreeIds } from './pipeline/proposedTreeIds.ts'
import { summariseTrees, type TreeSummary } from './pipeline/treeSummaries.ts'
import { coordinatePairsIn, headingsOf } from './reading/coordinateColumns.ts'
import {
  headingsNotFound,
  PRF_FIELDS,
  recogniseColumns,
  toRecords,
  TREE_FIELDS,
  type Tree,
} from './reading/fields.ts'
import { readTable, UnusableFileError, type SourceFile, type Table } from './reading/readTable.ts'

export interface SurveyFiles {
  trees: SourceFile
  prfs: SourceFile
}

export interface SurveyTotals {
  trees: number
  prfs: number
  /** PRFs left out because they match no tree. */
  unmatchedPrfs: number
  /** Trees that no PRF links to. */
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
  /** Columns that neither file has under any known heading. They are blank in the rows. */
  columnsNotFound: string[]
}

export type SurveyResult =
  | FinishedSurvey
  /** Nothing can be exported until every error is fixed. Each one says what to fix. */
  | { ok: false; errors: string[] }

/** The app's one entry point for processing: two files in, the finished All GLTA rows out. */
export async function processSurvey(files: SurveyFiles): Promise<SurveyResult> {
  const [treeTable, prfTable] = await Promise.all([tryToRead(files.trees), tryToRead(files.prfs)])
  if (treeTable instanceof UnusableFileError || prfTable instanceof UnusableFileError)
    return stop([treeTable, prfTable].flatMap((read) => (read instanceof Error ? read.message : [])))

  const treeColumns = recogniseColumns(treeTable, TREE_FIELDS)
  const prfColumns = recogniseColumns(prfTable, PRF_FIELDS)

  const coordinatePairs = coordinatePairsIn(treeTable, treeColumns)

  const missingColumns: string[] = []
  if (treeColumns.globalId === undefined)
    missingColumns.push(
      `${files.trees.name} has no GlobalID column, which links trees to their PRFs. Rename the right column to GlobalID, or check this is the tree file. ${headingsFound(treeTable)}`,
    )
  if (coordinatePairs.length === 0)
    missingColumns.push(
      `${files.trees.name} has no pair of coordinate columns, which say where the trees are in British National Grid. Rename the right columns to Easting and Northing, or to X and Y. ${headingsFound(treeTable)}`,
    )
  if (prfColumns.linkedTreeId === undefined)
    missingColumns.push(
      `${files.prfs.name} has no GlobalIDLinkSite column, which links PRFs to their trees. Rename the right column to GlobalIDLinkSite, or check this is the PRF file. ${headingsFound(prfTable)}`,
    )
  if (missingColumns.length > 0) return stop(missingColumns)

  const trees = toRecords(treeTable, TREE_FIELDS, treeColumns)
  const prfs = toRecords(prfTable, PRF_FIELDS, prfColumns)

  const repeatedTrees = findRepeatedTrees(trees)
  if (repeatedTrees.length > 0)
    return stop(repeatedTrees.map((sameId) => repeatedTreeError(files.trees, sameId)))

  const pairInDegrees = findPairInDegrees(trees, coordinatePairs)
  if (pairInDegrees)
    return stop([
      `${files.trees.name}: the ${headingsOf(pairInDegrees)} columns look like latitude/longitude. British National Grid is needed, with positions in metres such as 400000, 300000. Export the trees again in British National Grid.`,
    ])

  const { matchedTrees, unmatchedPrfs } = matchPrfs(trees, prfs)
  const notices: string[] = []

  notices.push(...locateTrees(trees, coordinatePairs))
  flagDistantTrees(trees)
  proposeTreeIds(trees)

  // Last, so that it checks the details as they will appear in the rows.
  flagMissingDetails(matchedTrees)

  const orderedTrees = unlocatedLast(matchedTrees)

  return {
    ok: true,
    rows: toOutputRows(orderedTrees),
    trees: summariseTrees(orderedTrees),
    totals: {
      trees: trees.length,
      prfs: prfs.length,
      unmatchedPrfs: unmatchedPrfs.length,
      treesWithoutPrfs: matchedTrees.filter(({ prfs }) => prfs.length === 0).length,
    },
    flagGroups: groupFlags(orderedTrees),
    notices,
    columnsNotFound: [
      ...headingsNotFound(TREE_FIELDS, treeColumns),
      ...headingsNotFound(PRF_FIELDS, prfColumns),
    ],
  }
}

function stop(errors: string[]): SurveyResult {
  return { ok: false, errors }
}

async function tryToRead(file: SourceFile): Promise<Table | UnusableFileError> {
  try {
    return await readTable(file)
  } catch (error) {
    if (error instanceof UnusableFileError) return error
    throw error
  }
}

function headingsFound(table: Table): string {
  return `Headings found: ${table.headings.filter((heading) => heading.trim() !== '').join(', ')}.`
}

const listFormat = new Intl.ListFormat('en-GB')

function repeatedTreeError(file: SourceFile, trees: Tree[]): string {
  const rows = listFormat.format(trees.map((tree) => String(tree.rowNumber)))
  return `${file.name}: rows ${rows} have the same GlobalID (${trees[0]?.globalId}). Each tree needs its own GlobalID, so remove or correct the repeated tree.`
}
