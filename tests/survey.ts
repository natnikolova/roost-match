import { madeUpExcelFile, type MadeUpRow } from '../samples/files.ts'
import { processSurvey, type SurveyResult } from '../src/processSurvey.ts'
import type { ColumnChoices } from '../src/reading/columnsToPick.ts'

/** Somewhere for trees to be, for tests that aren't about positions. */
const SOMEWHERE = { Easting: 400000, Northing: 300000 }

/**
 * Processes made-up tree and PRF rows as if they had been exported to Excel. Every tree is given
 * the same Easting and Northing unless it has its own.
 */
export async function processRows(trees: MadeUpRow[], prfs: MadeUpRow[]): Promise<SurveyResult> {
  return processRowsAsGiven(
    trees.map((tree) => ({ ...SOMEWHERE, ...tree })),
    prfs,
  )
}

/** The same, but with only the columns given, and with any columns that the user chose by hand. */
export async function processRowsAsGiven(
  trees: MadeUpRow[],
  prfs: MadeUpRow[],
  choices?: ColumnChoices,
): Promise<SurveyResult> {
  const files = {
    trees: await madeUpExcelFile('trees.xlsx', trees),
    prfs: await madeUpExcelFile('prfs.xlsx', prfs),
  }
  return processSurvey(files, choices)
}

export function finished(result: SurveyResult) {
  if (!result.ok) throw new Error(`Expected finished rows, got: ${JSON.stringify(result)}`)
  return result
}

export function stopped(result: SurveyResult) {
  if (result.ok) throw new Error('Expected errors, got finished rows')
  return result.errors
}
