import { expect, test } from 'vitest'
import { finished, processRows } from './survey.ts'

/** A tree and a PRF with every detail recorded, for tests to take details away from. */
const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak', DBH_cm: 85 }
const PRF = {
  GlobalIDLinkSite: 'tree-oak',
  'Feature Reference': 'a',
  'Feature Description': 'Knot-hole',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
}

test('flags a tree without a species on each of its rows', async () => {
  const result = await processRows(
    [
      { ...TREE, 'Tree Species': null },
      { ...TREE, OBJECTID: 8, GlobalID: 'tree-ash' },
    ],
    [PRF, { ...PRF, 'Feature Reference': 'b' }, { ...PRF, GlobalIDLinkSite: 'tree-ash' }],
  )

  expect(finished(result).rows.map((row) => row['Missing information'])).toEqual([
    'Tree species missing',
    'Tree species missing',
    null,
  ])
})

test('flags every missing detail of the tree and the PRF, listing them all on the row', async () => {
  const result = await processRows(
    [{ ...TREE, 'Tree Species': null, DBH_cm: null }],
    [
      PRF,
      {
        ...PRF,
        'Feature Reference': 'b',
        'Feature Description': null,
        'Feature Height': null,
        'Feature Orientation': null,
        'Feature PRF': null,
      },
    ],
  )

  const tooLow =
    'Indicative Tree PRF may be too low, because a Feature PRF is missing or not recognised'
  expect(finished(result).rows.map((row) => row['Missing information'])).toEqual([
    `${tooLow}; Tree species missing; DBH missing`,
    `${tooLow}; Tree species missing; DBH missing; Feature description missing; Feature height missing; Feature orientation missing; Feature PRF missing`,
  ])
})

test('counts <Null> and spaces alone as missing, but not a zero', async () => {
  const result = await processRows(
    [{ ...TREE, 'Tree Species': '<Null>', DBH_cm: ' <NULL> ' }],
    [{ ...PRF, 'Feature Height': 0, 'Feature Orientation': '  ' }],
  )

  expect(finished(result).rows).toMatchObject([
    { 'Missing information': 'Tree species missing; DBH missing; Feature orientation missing' },
  ])
})

test('does not flag blank safety comments, evidence, limitations or notes', async () => {
  const result = await processRows(
    [{ ...TREE, Tree_safety_comment: null }],
    [
      { ...PRF, 'GLTA Evidence': null, 'GLTA Limitations': null, 'GLTA Notes': null },
      { ...PRF, 'Feature Reference': 'b', 'GLTA Evidence': '<Null>', 'GLTA Limitations': '<Null>', 'GLTA Notes': '<Null>' },
    ],
  )

  expect(finished(result).rows.map((row) => row['Missing information'])).toEqual([null, null])
  expect(finished(result).flagGroups).toEqual([])
})

test('groups flags by type, with how many rows and which trees each one affects', async () => {
  const result = await processRows(
    [
      { ...TREE, OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': null },
      { ...TREE, OBJECTID: 8, GlobalID: 'tree-ash' },
      { ...TREE, OBJECTID: null, GlobalID: 'tree-elm' },
    ],
    [
      { ...PRF, GlobalIDLinkSite: 'tree-oak', 'Feature Height': null },
      { ...PRF, GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'b', 'Feature Height': null },
      { ...PRF, GlobalIDLinkSite: 'tree-ash' },
      { ...PRF, GlobalIDLinkSite: 'tree-elm', 'Feature Height': null },
    ],
  )

  expect(finished(result).flagGroups).toMatchObject([
    { type: 'Tree species missing', rows: 2, trees: [{ objectId: '7' }] },
    { type: 'Feature height missing', rows: 3, trees: [{ objectId: '7' }, { objectId: null, rowNumber: 4 }] },
  ])
})

test('names each flagged tree by its Proposed Tree ID and its Tree ID', async () => {
  const result = await processRows(
    [
      { ...TREE, 'Tree ID': 'T4', Northing: 300000, DBH_cm: null },
      { ...TREE, 'Tree ID': 'T9', Northing: 300500, OBJECTID: 8, GlobalID: 'tree-ash' },
    ],
    [PRF, { ...PRF, GlobalIDLinkSite: 'tree-ash' }],
  )

  expect(finished(result).flagGroups).toEqual([
    {
      type: 'DBH missing',
      rows: 1,
      trees: [{ proposedTreeId: 'T02', treeId: 'T4', objectId: '7', rowNumber: 2 }],
    },
  ])
})

test('names flagged trees with TBC wherever the sheet says TBC', async () => {
  const result = await processRows(
    [{ ...TREE, 'Tree ID': 'T4?', Easting: null, Northing: null, DBH_cm: null }],
    [PRF],
  )

  const { rows, flagGroups } = finished(result)
  expect(rows).toMatchObject([{ 'Tree ID': 'TBC', 'Proposed Tree ID': 'TBC' }])
  expect(flagGroups).toContainEqual({
    type: 'DBH missing',
    rows: 1,
    trees: [{ proposedTreeId: 'TBC', treeId: 'TBC', objectId: '7', rowNumber: 2 }],
  })
})
