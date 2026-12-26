import { expect, test } from 'vitest'
import { madeUpCsvFile, madeUpExcelFile } from '../samples/files.ts'
import { madeUpSurveyFiles } from '../samples/survey.ts'
import { processSurvey } from '../src/processSurvey.ts'
import { finished, stopped } from './survey.ts'

const TREES = [
  { OBJECTID: 7, GlobalID: 'tree-oak', PRARoostPotential: 'FAR', 'Tree Species': 'Oak', 'Tree Description': 'Old, "leaning"\nand hollow', DBH_cm: 85.5, Easting: 325183.25, Northing: 673539 },
]
const PRFS = [
  { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a', CreateDate: '2026-03-02', 'GLTA Notes': 'Café side, 2–3 m', 'GLTA Evidence': '<Null>' },
  { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'b', CreateDate: '2026-03-02', 'GLTA Notes': null, 'GLTA Evidence': '007' },
]

test('gives the same rows from CSV files as from Excel files', async () => {
  const fromExcel = await processSurvey({
    trees: await madeUpExcelFile('trees.xlsx', TREES),
    prfs: await madeUpExcelFile('prfs.xlsx', PRFS),
  })
  const fromCsv = await processSurvey({
    trees: madeUpCsvFile('trees.csv', TREES),
    prfs: madeUpCsvFile('prfs.CSV', PRFS),
  })

  expect(finished(fromExcel).rows).toHaveLength(2)
  expect(finished(fromCsv)).toEqual(finished(fromExcel))
})

test('reads accents in a CSV saved by Excel as Windows-1252', async () => {
  const text = 'GlobalIDLinkSite,GLTA Notes\r\ntree-oak,Café side\r\n'
  const result = await processSurvey({
    trees: madeUpCsvFile('trees.csv', TREES),
    prfs: { name: 'prfs.csv', bytes: Uint8Array.from(text, (character) => character.charCodeAt(0)) },
  })

  expect(finished(result).rows).toMatchObject([{ 'GLTA Notes': 'Café side' }])
})

test('points to rows by their number in the file, counting blank rows', async () => {
  const trees = 'OBJECTID,GlobalID,X,Y\r\n,,,\r\n7,tree-oak,1,1\r\n8,tree-oak,1,1\r\n\r\n'
  const result = await processSurvey({
    trees: { name: 'trees.csv', bytes: new TextEncoder().encode(trees) },
    prfs: madeUpCsvFile('prfs.csv', PRFS),
  })

  expect(stopped(result)).toEqual([expect.stringContaining('rows 3 and 4 have the same GlobalID')])
})

test('counts trees and PRFs without blank rows', async () => {
  const result = await processSurvey({
    trees: { name: 'trees.csv', bytes: new TextEncoder().encode('OBJECTID,GlobalID,X,Y\r\n7,tree-oak,325183,673539\r\n,,,\r\n') },
    prfs: { name: 'prfs.csv', bytes: new TextEncoder().encode('GlobalIDLinkSite,FeatRef\r\n,\r\ntree-oak,a\r\n') },
  })

  expect(finished(result).totals).toMatchObject({ trees: 1, prfs: 1, unmatchedPrfs: 0 })
})

test('writes a date that Excel stored in a cell as plain text', async () => {
  const result = await processSurvey({
    trees: await madeUpExcelFile('trees.xlsx', TREES),
    prfs: await madeUpExcelFile('prfs.xlsx', [
      { GlobalIDLinkSite: 'tree-oak', 'GLTA Notes': new Date('2026-03-02T00:00:00Z') },
      { GlobalIDLinkSite: 'tree-oak', 'GLTA Notes': new Date('2026-03-02T14:05:09Z') },
    ]),
  })

  expect(finished(result).rows).toMatchObject([
    { 'GLTA Notes': '2026-03-02' },
    { 'GLTA Notes': '2026-03-02 14:05:09' },
  ])
})

test('stops when a file cannot be read, and says what to do', async () => {
  const result = await processSurvey({
    trees: { name: 'trees.xls', bytes: new TextEncoder().encode('not a workbook') },
    prfs: { name: 'prfs.csv', bytes: new Uint8Array() },
  })

  expect(stopped(result)).toEqual([
    "trees.xls couldn't be read. Open it in Excel, save it as .xlsx or .csv, and select it again.",
    'prfs.csv is empty. Check it is the right file, or export it again.',
  ])
})

test('finishes the made-up sample files', async () => {
  const { trees, prfs } = await madeUpSurveyFiles()

  const { rows, totals, columnsNotFound } = finished(await processSurvey({ trees, prfs }))

  expect(rows).toHaveLength(17)
  expect(totals).toEqual({ trees: 9, prfs: 18, unmatchedPrfs: 2, treesWithoutPrfs: 1 })
  expect(columnsNotFound).toEqual([])
})
