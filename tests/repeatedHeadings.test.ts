import { expect, test } from 'vitest'
import { finished, processRowsAsGiven } from './survey.ts'

const TREE = { GlobalID: 'tree-oak', 'Tree Species': 'Oak', Easting: 400000, Northing: 300000 }
const PRF = { GlobalIDLinkSite: 'tree-oak', FeatRef: 'a' }

const aboutTwoColumns = (notices: string[]) => notices.filter((notice) => notice.includes('columns that fit'))

test('ignores an empty column when another one fits the same field', async () => {
  const result = await processRowsAsGiven(
    [
      { ...TREE, 'Tree ID': null, TreeNo: 'T1' },
      { ...TREE, GlobalID: 'tree-ash', 'Tree ID': '<Null>', TreeNo: 'T2' },
    ],
    [PRF],
  )

  expect(finished(result).rows.map((row) => row['Tree ID'])).toEqual(['T1', 'T2'])
  expect(aboutTwoColumns(finished(result).notices)).toEqual([])
})

test('says which of two columns with differing values is used, and lets the other be picked', async () => {
  const trees = [TREE, { ...TREE, GlobalID: 'tree-ash' }]
  const prfs = [
    { ...PRF, 'GLTA Roost Suitability': 'FAR', 'Feature PRF': 'PRF-I' },
    { ...PRF, GlobalIDLinkSite: 'tree-ash', 'GLTA Roost Suitability': 'PRF-M', 'Feature PRF': null },
  ]
  const result = await processRowsAsGiven(trees, prfs)

  expect(finished(result).rows.map((row) => row['Feature PRF'])).toEqual(['PRF-I', null])
  expect(aboutTwoColumns(finished(result).notices)).toEqual([
    'prfs.xlsx has 2 columns that fit Feature PRF, with different values: Feature PRF and GLTA Roost Suitability. Feature PRF is used. If that is wrong, choose the other column.',
  ])
  const toPick = result.columnsToPick.find(({ file }) => file === 'prfs')
  expect(toPick?.fields).toContainEqual({ field: 'rating', label: 'Feature PRF', required: false, using: 3 })
  expect(finished(result).columnsNotFound).not.toContain('Feature PRF')

  const picked = finished(await processRowsAsGiven(trees, prfs, { prfs: { rating: 2 } }))
  expect(picked.rows.map((row) => row['Feature PRF'])).toEqual(['FAR', 'PRF-M'])
  expect(aboutTwoColumns(picked.notices)).toEqual([])
})

test('says nothing about two columns with the same values', async () => {
  const result = await processRowsAsGiven([{ ...TREE, Species: ' Oak' }], [PRF])

  expect(aboutTwoColumns(finished(result).notices)).toEqual([])
  expect(result.columnsToPick[0]?.fields.map(({ field }) => field)).not.toContain('species')
})

test('tells two columns with the same heading apart by their letters', async () => {
  const result = await processRowsAsGiven([{ ...TREE, 'Tree Species *': 'Ash' }], [PRF])

  expect(aboutTwoColumns(finished(result).notices)).toEqual([
    'trees.xlsx has 2 columns that fit Tree Species, with different values: Tree Species (column B) and Tree Species * (column E). Tree Species (column B) is used. If that is wrong, choose the other column.',
  ])
})

test('keeps its own rule for Easting/Northing and X/Y, which often differ a little', async () => {
  const result = await processRowsAsGiven([{ ...TREE, X: 400003, Y: 299998 }], [PRF])

  expect(aboutTwoColumns(finished(result).notices)).toEqual([])
})
