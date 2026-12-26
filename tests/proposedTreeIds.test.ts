import { expect, test } from 'vitest'
import type { MadeUpRow } from '../samples/files.ts'
import { finished, processRowsAsGiven } from './survey.ts'

/** Processes trees that each have one PRF, and gives the finished survey. */
async function processTrees(trees: MadeUpRow[]) {
  const withIds = trees.map((tree) => ({ GlobalID: `tree-${tree['OBJECTID']}`, ...tree }))
  const prfs = withIds.map(({ GlobalID }) => ({ GlobalIDLinkSite: GlobalID, 'Feature Reference': 'a' }))
  return finished(await processRowsAsGiven(withIds, prfs))
}

type Survey = Awaited<ReturnType<typeof processTrees>>

/** OBJECTID → Proposed Tree ID, whatever order the rows are in. */
function proposedIds({ rows }: Survey) {
  return Object.fromEntries(rows.map((row) => [row['OBJECTID'], row['Proposed Tree ID']]))
}

test('numbers trees from north to south, then west to east, then by OBJECTID', async () => {
  const trees = [
    { OBJECTID: 10, Easting: 400500, Northing: 300100 },
    { OBJECTID: 9, Easting: 400500, Northing: 300100 },
    { OBJECTID: 3, Easting: 400100, Northing: 300100 },
    { OBJECTID: 4, Easting: 400900, Northing: 300100.5 },
    { OBJECTID: 5, Easting: 400000, Northing: 300000 },
  ]
  const expected = { 4: 'T01', 3: 'T02', 9: 'T03', 10: 'T04', 5: 'T05' }

  expect(proposedIds(await processTrees(trees))).toEqual(expected)
  expect(proposedIds(await processTrees(trees.toReversed()))).toEqual(expected)
})

test('pads labels to two digits, and goes on to T100', async () => {
  const trees = Array.from({ length: 100 }, (_, index) => ({
    OBJECTID: index + 1,
    Easting: 400000,
    Northing: 300000 - index,
  }))

  expect(proposedIds(await processTrees(trees))).toMatchObject({ 1: 'T01', 9: 'T09', 99: 'T99', 100: 'T100' })
})

test('does not depend on the file order for trees with the same position and no OBJECTID', async () => {
  const place = { OBJECTID: null, Easting: 400000, Northing: 300000 }
  const trees = [
    { ...place, GlobalID: 'tree-b', 'Tree Species': 'Ash' },
    { ...place, GlobalID: 'tree-a', 'Tree Species': 'Oak' },
    { ...place, GlobalID: 'tree-c', 'Tree Species': 'Elm', OBJECTID: 7 },
  ]
  const speciesById = ({ rows }: Survey) =>
    Object.fromEntries(rows.map((row) => [row['Proposed Tree ID'], row['Tree Species']]))

  const expected = { T01: 'Elm', T02: 'Oak', T03: 'Ash' }
  expect(speciesById(await processTrees(trees))).toEqual(expected)
  expect(speciesById(await processTrees(trees.toReversed()))).toEqual(expected)
})

test('gives all rows of a tree the same label, and counts a tree with no PRF', async () => {
  const result = await processRowsAsGiven(
    [
      { OBJECTID: 1, GlobalID: 'tree-north', Easting: 400000, Northing: 300300 },
      { OBJECTID: 2, GlobalID: 'tree-without-prfs', Easting: 400000, Northing: 300200 },
      { OBJECTID: 3, GlobalID: 'tree-south', Easting: 400000, Northing: 300100 },
    ],
    [
      { GlobalIDLinkSite: 'tree-south', 'Feature Reference': 'a' },
      { GlobalIDLinkSite: 'tree-north', 'Feature Reference': 'a' },
      { GlobalIDLinkSite: 'tree-south', 'Feature Reference': 'b' },
    ],
  )

  const labels = finished(result).rows.map((row) => [row['OBJECTID'], row['Proposed Tree ID']])
  expect(labels.filter(([objectId]) => objectId === 3)).toEqual([[3, 'T03'], [3, 'T03']])
  expect(labels).toContainEqual([1, 'T01'])
})

test('labels trees with no usable position TBC and puts them at the bottom, using up no number', async () => {
  const survey = await processTrees([
    { OBJECTID: 1, Easting: null, Northing: null },
    { OBJECTID: 2, Easting: 400000, Northing: 300000 },
    { OBJECTID: 3, Easting: 900000, Northing: 300200 },
    { OBJECTID: 4, Easting: 400000, Northing: 300100 },
  ])

  expect(survey.rows.map((row) => [row['OBJECTID'], row['Proposed Tree ID']])).toEqual([
    [2, 'T02'],
    [4, 'T01'],
    [1, 'TBC'],
    [3, 'TBC'],
  ])
})

const FAR_AWAY = 'Possible recording fault: more than 50 km from the middle of the project'

/** The OBJECTIDs of the trees flagged as far away. */
function farAway({ flagGroups }: Survey) {
  const trees = flagGroups.find(({ type }) => type === FAR_AWAY)?.trees ?? []
  return trees.map(({ objectId }) => objectId)
}

test('flags a tree more than 50 km from the middle of the project, and still numbers it', async () => {
  const survey = await processTrees([
    { OBJECTID: 1, Easting: 400000, Northing: 300000 },
    { OBJECTID: 2, Easting: 400000, Northing: 300000 },
    { OBJECTID: 3, Easting: 400000, Northing: 300000 },
    { OBJECTID: 4, Easting: 430000, Northing: 340000 },
    { OBJECTID: 5, Easting: 430000, Northing: 340001 },
    { OBJECTID: 6, Easting: null, Northing: null },
  ])

  expect(farAway(survey)).toEqual(['5'])
  expect(survey.trees.filter(({ farAway }) => farAway).map(({ objectId }) => objectId)).toEqual([5])
  expect(proposedIds(survey)).toEqual({ 5: 'T01', 4: 'T02', 1: 'T03', 2: 'T04', 3: 'T05', 6: 'TBC' })
  expect(survey.rows.find((row) => row['OBJECTID'] === 5)?.['Missing information']).toContain(FAR_AWAY)
})

test('one faulty position does not drag the middle away from the other trees', async () => {
  const survey = await processTrees([
    { OBJECTID: 1, Easting: 400000, Northing: 300000 },
    { OBJECTID: 2, Easting: 400200, Northing: 300100 },
    { OBJECTID: 3, Easting: 400100, Northing: 1200000 },
  ])

  expect(farAway(survey)).toEqual(['3'])
})

test('gives each tree with its IDs, species, position, rating and PRFs, for the tree plot', async () => {
  const result = await processRowsAsGiven(
    [
      { OBJECTID: 1, GlobalID: 'tree-oak', 'Tree ID': 'T3', 'Tree Species': 'Oak', Easting: '400,000.5', Northing: 300000, 'Tree PRF': 'PRF-M' },
      { OBJECTID: 2, GlobalID: 'tree-ash', 'Tree ID': 'T4', 'Tree Species': 'Ash', Easting: 400000, Northing: 300100, 'Tree PRF': 'FAR' },
      { OBJECTID: 3, GlobalID: 'tree-elm', 'Tree ID': 'T5', 'Tree Species': null, Easting: null, Northing: null },
    ],
    [
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a', 'Feature PRF': 'PRF-I' },
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'b', 'Feature PRF': 'PRF-M' },
      { GlobalIDLinkSite: 'tree-elm', 'Feature Reference': 'a' },
    ],
  )

  expect(finished(result).trees).toMatchObject([
    {
      objectId: 1,
      treeId: 'T3',
      proposedTreeId: 'T02',
      species: 'Oak',
      position: { easting: 400000.5, northing: 300000 },
      rating: 'PRF-M',
      prfs: 2,
    },
    {
      objectId: 2,
      treeId: 'T4',
      proposedTreeId: 'T01',
      species: 'Ash',
      position: { easting: 400000, northing: 300100 },
      rating: 'FAR',
      prfs: 0,
    },
    {
      objectId: 3,
      treeId: 'T5',
      proposedTreeId: 'TBC',
      species: null,
      position: null,
      rating: null,
      prfs: 1,
    },
  ])
})
