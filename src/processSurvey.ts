import { letterPrfs } from './pipeline/featureReferences.ts'
import { groupFlags, type FlagGroup } from './pipeline/flags.ts'
import { findRepeatedTrees, matchPrfs } from './pipeline/matchPrfs.ts'
import { flagMissingDetails } from './pipeline/missingDetails.ts'
import { toOutputRows, type OutputRow } from './pipeline/outputRows.ts'
import { flagRatings } from './pipeline/ratings.ts'
import { inRowOrder } from './pipeline/rowOrder.ts'
import { settleTreeIds } from './pipeline/treeIds.ts'
import { addPrfsToTreesWithout } from './pipeline/treesWithoutPrfs.ts'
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
  /** Trees that no PRF links to. Each one still has a row, made from the tree's own details. */
  treesWithoutPrfs: number
}

export interface FinishedSurvey {
  ok: true
  rows: OutputRow[]
  totals: SurveyTotals
  /** What Missing information says across all rows, grouped by type of flag. */
  flagGroups: FlagGroup[]
  /** What to know about the files as a whole, in plain sentences. */
  notices: string[]
  /** Columns of All GLTA that neither file has under any known heading. */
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

  const missingIds: string[] = []
  if (treeColumns.globalId === undefined)
    missingIds.push(
      `${files.trees.name} has no GlobalID column, which links trees to their PRFs. Rename the right column to GlobalID, or check this is the tree file. ${headingsFound(treeTable)}`,
    )
  if (prfColumns.linkedTreeId === undefined)
    missingIds.push(
      `${files.prfs.name} has no GlobalIDLinkSite column, which links PRFs to their trees. Rename the right column to GlobalIDLinkSite, or check this is the PRF file. ${headingsFound(prfTable)}`,
    )
  if (missingIds.length > 0) return stop(missingIds)

  const trees = toRecords(treeTable, TREE_FIELDS, treeColumns)
  const prfs = toRecords(prfTable, PRF_FIELDS, prfColumns)

  const repeatedTrees = findRepeatedTrees(trees)
  if (repeatedTrees.length > 0)
    return stop(repeatedTrees.map((sameId) => repeatedTreeError(files.trees, sameId)))

  const { matchedTrees, unmatchedPrfs } = matchPrfs(trees, prfs)
  const notices: string[] = []

  const treesWithoutPrfs = matchedTrees.filter(({ prfs }) => prfs.length === 0).length
  if (trees.length > 0 && treesWithoutPrfs === trees.length)
    notices.push(
      'No PRF matches any tree, so every row uses the tree’s own details. Check that both files are from the same project and in the right boxes.',
    )

  letterPrfs(matchedTrees)
  // Before trees without PRFs get one, because its rating is the tree's own: nothing to compare.
  flagRatings(matchedTrees)
  addPrfsToTreesWithout(matchedTrees)

  notices.push(...settleTreeIds(trees, treeColumns.treeId !== undefined))

  // Last, so that it checks the details as they will appear in the rows.
  flagMissingDetails(matchedTrees)

  // After everything that can change a Tree ID, a position or a Feature Reference, or add a row.
  const orderedTrees = inRowOrder(matchedTrees)

  // Without a Tree ID column, Tree IDs are TBC rather than blank, and a notice says so.
  const { treeId: _, ...fieldsLeftBlank } = TREE_FIELDS

  return {
    ok: true,
    rows: toOutputRows(orderedTrees),
    totals: {
      trees: trees.length,
      prfs: prfs.length,
      unmatchedPrfs: unmatchedPrfs.length,
      treesWithoutPrfs,
    },
    flagGroups: groupFlags(orderedTrees),
    notices,
    columnsNotFound: [
      ...headingsNotFound(fieldsLeftBlank, treeColumns),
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
