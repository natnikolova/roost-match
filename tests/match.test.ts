import { expect, test } from 'vitest'
import { finished, processRows, stopped } from './survey.ts'

test('gives one row per PRF, with its tree details repeated', async () => {
  const result = await processRows(
    [
      { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak' },
      { OBJECTID: 8, GlobalID: 'tree-ash', 'Tree Species': 'Ash' },
    ],
    [
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a', 'Feature Description': 'Knot-hole' },
      { GlobalIDLinkSite: 'tree-ash', 'Feature Reference': 'a', 'Feature Description': 'Tear-out' },
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'b', 'Feature Description': 'Wound' },
    ],
  )

  expect(
    finished(result).rows.map((row) => [
      row['OBJECTID'],
      row['Tree Species'],
      row['Feature Reference'],
      row['Feature Description'],
    ]),
  ).toEqual([
    [7, 'Oak', 'a', 'Knot-hole'],
    [7, 'Oak', 'b', 'Wound'],
    [8, 'Ash', 'a', 'Tear-out'],
  ])
})

test('joins on GlobalID ignoring case and braces', async () => {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: '{0A1B2C3D-0000-4000-8000-00000000000A}' }],
    [{ GlobalIDLinkSite: '0a1b2c3d-0000-4000-8000-00000000000a', 'Feature Reference': 'a' }],
  )

  expect(finished(result).rows).toMatchObject([{ OBJECTID: 7, 'Feature Reference': 'a' }])
})

test("never joins on the tree file's own GlobalIDLinkSite", async () => {
  const result = await processRows(
    [
      { OBJECTID: 7, GlobalIDLinkSite: 'tree-ash', GlobalID: 'tree-oak' },
      { OBJECTID: 8, GlobalIDLinkSite: 'tree-oak', GlobalID: 'tree-ash' },
    ],
    [{ GlobalIDLinkSite: 'tree-ash', 'Feature Reference': 'a' }],
  )

  expect(finished(result).rows).toMatchObject([{ OBJECTID: 8, 'Feature Reference': 'a' }])
})

test('leaves out and counts PRFs that match no tree', async () => {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: 'tree-oak' }],
    [
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' },
      { GlobalIDLinkSite: 'tree-elsewhere', 'Feature Reference': 'b' },
      { GlobalIDLinkSite: null, 'Feature Reference': 'c' },
    ],
  )

  const { rows, totals } = finished(result)
  expect(rows).toMatchObject([{ 'Feature Reference': 'a' }])
  expect(totals.unmatchedPrfs).toBe(2)
})

test('never joins a PRF without a link to a tree without a GlobalID', async () => {
  const result = await processRows(
    [
      { OBJECTID: 7, GlobalID: null },
      { OBJECTID: 8, GlobalID: '<Null>' },
    ],
    [
      { GlobalIDLinkSite: null, 'Feature Reference': 'a' },
      { GlobalIDLinkSite: '<Null>', 'Feature Reference': 'b' },
    ],
  )

  const { rows, totals } = finished(result)
  expect(rows).toEqual([])
  expect(totals.unmatchedPrfs).toBe(2)
})

test('stops when two trees have the same GlobalID, and says which rows to fix', async () => {
  const result = await processRows(
    [
      { OBJECTID: 7, GlobalID: '{TREE-OAK}' },
      { OBJECTID: 8, GlobalID: 'tree-ash' },
      { OBJECTID: 9, GlobalID: 'tree-oak' },
    ],
    [{ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' }],
  )

  expect(stopped(result)).toEqual([
    'trees.xlsx: rows 2 and 4 have the same GlobalID ({TREE-OAK}). Each tree needs its own GlobalID, so remove or correct the repeated tree.',
  ])
})

test('stops when either ID column is missing, and lists the headings it found', async () => {
  const result = await processRows(
    [{ OBJECTID: 7, 'Tree Species': 'Oak', GlobalIDLinkSite: 'tree-oak' }],
    [{ GlobalID: 'prf-1', 'Feature Reference': 'a' }],
  )

  expect(stopped(result)).toEqual([
    'trees.xlsx has no GlobalID column, which links trees to their PRFs. Rename the right column to GlobalID, or check this is the tree file. Headings found: Easting, Northing, OBJECTID, Tree Species, GlobalIDLinkSite.',
    'prfs.xlsx has no GlobalIDLinkSite column, which links PRFs to their trees. Rename the right column to GlobalIDLinkSite, or check this is the PRF file. Headings found: GlobalID, Feature Reference.',
  ])
})

test('also joins on a PRF link column headed GlobalIDLinks', async () => {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: 'tree-oak' }],
    [{ GlobalIDLinks: 'tree-oak', 'Feature Reference': 'a' }],
  )

  expect(finished(result).rows).toMatchObject([{ OBJECTID: 7, 'Feature Reference': 'a' }])
})

test('counts trees that no PRF links to, which get no row yet', async () => {
  const result = await processRows(
    [
      { OBJECTID: 7, GlobalID: 'tree-oak' },
      { OBJECTID: 8, GlobalID: 'tree-ash' },
    ],
    [{ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' }],
  )

  const { rows, totals } = finished(result)
  expect(rows).toMatchObject([{ OBJECTID: 7 }])
  expect(totals.treesWithoutPrfs).toBe(1)
})
