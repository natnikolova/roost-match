import { madeUpExcelFile, type MadeUpRow } from '../samples/files.ts'
import { processSurvey, type SurveyResult } from '../src/processSurvey.ts'

/** Processes made-up tree and PRF rows as if they had been exported to Excel. */
export async function processRows(trees: MadeUpRow[], prfs: MadeUpRow[]): Promise<SurveyResult> {
  return processSurvey({
    trees: await madeUpExcelFile('trees.xlsx', trees),
    prfs: await madeUpExcelFile('prfs.xlsx', prfs),
  })
}

export function finished(result: SurveyResult) {
  if (!result.ok) throw new Error(`Expected finished rows, got: ${JSON.stringify(result)}`)
  return result
}

export function stopped(result: SurveyResult) {
  if (result.ok) throw new Error('Expected errors, got finished rows')
  return result.errors
}
