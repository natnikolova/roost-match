import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { madeUpCsvFile } from './files.ts'
import { MADE_UP_PRFS, MADE_UP_TREES, madeUpSurveyFiles } from './survey.ts'

const folder = new URL('../sample-files/', import.meta.url)
const { trees, prfs } = await madeUpSurveyFiles()

await mkdir(folder, { recursive: true })
for (const file of [
  trees,
  prfs,
  madeUpCsvFile('sample-trees.csv', MADE_UP_TREES),
  madeUpCsvFile('sample-prfs.csv', MADE_UP_PRFS),
])
  await writeFile(new URL(file.name, folder), file.bytes)

console.log(`Wrote made-up tree and PRF files, as .xlsx and .csv, to ${fileURLToPath(folder)}`)
