import { expect, test } from 'vitest'
import { madeUpCsvFile, madeUpExcelFile, type MadeUpRow } from '../samples/files.ts'
import { processSurvey } from '../src/processSurvey.ts'
import { withErrorCells } from './madeUpFiles.ts'
import { finished } from './survey.ts'

const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak', DBH_cm: 85, Easting: 400000, Northing: 300000 }
const PRF = {
  GlobalIDLinkSite: 'tree-oak',
  'Feature Reference': 'a',
  'Feature Description': 'Knot-hole',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
  'GLTA Evidence': null,
}

/** Finished rows of a workbook where text such as #N/A is an error cell. */
async function rowsOf(trees: MadeUpRow[], prfs: MadeUpRow[]) {
  const result = await processSurvey({
    trees: withErrorCells(await madeUpExcelFile('trees.xlsx', trees)),
    prfs: withErrorCells(await madeUpExcelFile('prfs.xlsx', prfs)),
  })
  return finished(result).rows
}

test('keeps the text of an Excel error and flags it', async () => {
  const rows = await rowsOf(
    [{ ...TREE, DBH_cm: '#REF!' }],
    [{ ...PRF, 'Feature Height': '#N/A', 'GLTA Evidence': '#VALUE!' }],
  )

  expect(rows).toMatchObject([
    {
      DBH_cm: '#REF!',
      'Feature Height': '#N/A',
      'GLTA Evidence': '#VALUE!',
      'Missing information':
        'Excel error in DBH_cm: #REF!; Excel error in Feature Height: #N/A; Excel error in GLTA Evidence: #VALUE!',
    },
  ])
})

test('flags an Excel error in a CSV as well', async () => {
  const result = await processSurvey({
    trees: madeUpCsvFile('trees.csv', [TREE]),
    prfs: madeUpCsvFile('prfs.csv', [{ ...PRF, 'Feature Orientation': '#N/A' }]),
  })

  expect(finished(result).rows).toMatchObject([
    { 'Missing information': 'Excel error in Feature Orientation: #N/A' },
  ])
})

test('says an Excel error in the coordinates or the rating with the flag they already have', async () => {
  const rows = await rowsOf([{ ...TREE, Easting: '#N/A' }], [{ ...PRF, 'Feature PRF': '#N/A' }])

  expect(rows[0]?.X).toBe('N/A - missing coordinates')
  expect(rows[0]?.['Missing information']).toContain("Coordinates can't be read: #N/A, 300000")
  expect(rows[0]?.['Missing information']).toContain('Feature PRF not recognised: "#N/A"')
  expect(rows[0]?.['Missing information']).not.toContain('Excel error')
})

test('never matches a PRF to a tree by an Excel error in both IDs', async () => {
  const rows = await rowsOf(
    [{ ...TREE, GlobalID: '#N/A' }, { ...TREE, GlobalID: '#N/A', OBJECTID: 8 }],
    [{ ...PRF, GlobalIDLinkSite: '#N/A' }],
  )

  expect(rows.map((row) => row['Feature Description'])).toEqual(['See GLTA Notes', 'See GLTA Notes'])
})

test('gives a letter to a PRF whose letter is an Excel error, keeping the other letters', async () => {
  const rows = await rowsOf([TREE], [{ ...PRF, 'Feature Reference': '#N/A' }, PRF])

  expect(rows).toMatchObject([
    { 'Feature Reference': 'a', 'Missing information': null },
    { 'Feature Reference': 'b', 'Missing information': 'Feature Reference changed from "#N/A"' },
  ])
})
