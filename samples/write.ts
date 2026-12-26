import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { madeUpCsvFile, madeUpExcelFile, type MadeUpFile } from './files.ts'
import { LARGE_MADE_UP_PRFS, LARGE_MADE_UP_TREES } from './largeSurvey.ts'
import { MADE_UP_PRFS, MADE_UP_TREES, madeUpSurveyFiles } from './survey.ts'

const folder = new URL('../sample-files/', import.meta.url)

await mkdir(folder, { recursive: true })
for (const file of process.argv.includes('--large') ? await largeSurvey() : await smallSurvey())
  await writeFile(new URL(file.name, folder), file.bytes)

console.log(`Wrote made-up tree and PRF files, as .xlsx and .csv, to ${fileURLToPath(folder)}`)

async function smallSurvey(): Promise<MadeUpFile[]> {
  const { trees, prfs } = await madeUpSurveyFiles()
  return [
    trees,
    prfs,
    madeUpCsvFile('sample-trees.csv', MADE_UP_TREES),
    madeUpCsvFile('sample-prfs.csv', MADE_UP_PRFS),
  ]
}

async function largeSurvey(): Promise<MadeUpFile[]> {
  return [
    await madeUpExcelFile('large-sample-trees.xlsx', LARGE_MADE_UP_TREES),
    await madeUpExcelFile('large-sample-prfs.xlsx', LARGE_MADE_UP_PRFS),
    madeUpCsvFile('large-sample-trees.csv', LARGE_MADE_UP_TREES),
    madeUpCsvFile('large-sample-prfs.csv', LARGE_MADE_UP_PRFS),
  ]
}
