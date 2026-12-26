import { expect, test } from 'vitest'
import { finished, processRows } from './survey.ts'

const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak', DBH_cm: 85 }
const PRF = {
  GlobalIDLinkSite: 'tree-oak',
  'Feature Reference': 'a',
  'Feature Description': 'Knot-hole',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
}

test('flags a tree without a GlobalID, which no PRF can be matched to', async () => {
  const result = await processRows([TREE, { ...TREE, OBJECTID: 8, GlobalID: '<Null>' }], [PRF])

  expect(finished(result).rows.map((row) => row['Missing information'])).toEqual([
    null,
    expect.stringMatching(/^GlobalID missing, so no PRF can be matched to this tree; No linked PRF/),
  ])
})

test('gives the rows of PRFs without a link, apart from the count of PRFs that match no tree', async () => {
  const result = await processRows(
    [TREE],
    [PRF, { ...PRF, GlobalIDLinkSite: null }, { ...PRF, GlobalIDLinkSite: 'tree-elsewhere' }, { ...PRF, GlobalIDLinkSite: '#N/A' }],
  )

  expect(finished(result).totals.unmatchedPrfs).toBe(3)
  expect(finished(result).notices).toContain(
    '2 PRFs have no GlobalIDLinkSite, so they match no tree and are left out: rows 3 and 5 of prfs.xlsx.',
  )
  expect(finished(result).notices.join()).not.toContain('tree-elsewhere')
})

test('says so when the trees are from several projects', async () => {
  const trees = ['Example Wood', 'Example Fen', 'example  wood '].map((Project, index) => ({
    ...TREE,
    GlobalID: `tree-${index}`,
    Project,
  }))
  const { notices } = finished(await processRows(trees, [PRF]))

  expect(notices).toContain(
    'trees.xlsx has trees from 2 projects: Example Wood (2 trees) and Example Fen (1 tree). They are numbered together. Check that they belong in one file.',
  )
})

test('says so when some trees have no project', async () => {
  const trees = ['Example Wood', null, '<Null>'].map((Project, index) => ({
    ...TREE,
    GlobalID: `tree-${index}`,
    Project,
  }))
  const { notices } = finished(await processRows(trees, [PRF]))

  expect(notices).toContain('2 trees have no project: rows 3 and 4 of trees.xlsx.')
  expect(notices.join()).not.toContain('projects')
})

test('says nothing about projects when all trees have the same one', async () => {
  const result = await processRows([{ ...TREE, Project: 'Example Wood' }], [PRF])

  expect(finished(result).notices.join()).not.toContain('project')
})

test('keeps both rows when a PRF is in the file twice, and flags them as possible duplicates', async () => {
  const result = await processRows(
    [TREE],
    [
      { ...PRF, GlobalID: '{PRF-1}', 'Feature Reference': 'a' },
      { ...PRF, GlobalID: 'prf-1', 'Feature Reference': 'b' },
      { ...PRF, GlobalID: 'prf-2', 'Feature Reference': 'c' },
      { ...PRF, GlobalID: null, 'Feature Reference': 'd' },
      { ...PRF, GlobalID: null, 'Feature Reference': 'e' },
    ],
  )

  expect(finished(result).rows.map((row) => row['Missing information'])).toEqual([
    'Possible duplicate: same PRF GlobalID as row 3 of the PRF file',
    'Possible duplicate: same PRF GlobalID as row 2 of the PRF file',
    null,
    null,
    null,
  ])
  expect(finished(result).flagGroups).toMatchObject([
    { type: 'Possible duplicate PRF', rows: 2, trees: [{ objectId: '7' }] },
  ])
})

test('does not ask for the GlobalID of PRFs when their file has none', async () => {
  const result = finished(await processRows([TREE], [PRF]))

  expect(result.columnsNotFound).not.toContain('GlobalID')
  expect(result.columnsToPick.flatMap(({ fields }) => fields.map(({ field }) => field))).not.toContain('globalId')
})
