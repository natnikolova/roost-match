import { expect, test } from 'vitest'
import { finished, processRows } from './survey.ts'

/** The Feature References of one tree's PRFs, in the order the finished rows have them. */
async function orderOfFeatures(featureReferences: (string | number | null)[]) {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: 'tree-oak', 'Tree ID': 'T1' }],
    featureReferences.map((letter) => ({ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': letter })),
  )
  return finished(result).rows.map((row) => row['Feature Reference'])
}

test('orders rows by Tree ID as a number, whatever the OBJECTIDs, and keeps the OBJECTIDs', async () => {
  const result = await processRows(
    [
      { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree ID': 'T10' },
      { OBJECTID: 8, GlobalID: 'tree-ash', 'Tree ID': 'T2' },
      { OBJECTID: 9, GlobalID: 'tree-elm', 'Tree ID': 'T1' },
    ],
    [
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' },
      { GlobalIDLinkSite: 'tree-ash', 'Feature Reference': 'a' },
      { GlobalIDLinkSite: 'tree-elm', 'Feature Reference': 'a' },
    ],
  )

  expect(finished(result).rows.map((row) => [row['Tree ID'], row['OBJECTID']])).toEqual([
    ['T1', 9],
    ['T2', 8],
    ['T10', 7],
  ])
})

test('orders rows by OBJECTID when Tree IDs are TBC, with trees that have none last and kept apart', async () => {
  const result = await processRows(
    [
      { OBJECTID: null, GlobalID: 'tree-elm', 'Tree ID': 'T1', 'Tree Species': 'Elm' },
      { OBJECTID: '<Null>', GlobalID: 'tree-yew', 'Tree ID': 'T4', 'Tree Species': 'Yew' },
      { OBJECTID: 10, GlobalID: 'tree-oak', 'Tree ID': 'T2', 'Tree Species': 'Oak' },
      { OBJECTID: 9, GlobalID: 'tree-ash', 'Tree ID': '?', 'Tree Species': 'Ash' },
    ],
    ['tree-elm', 'tree-yew', 'tree-oak', 'tree-ash'].flatMap((tree) => [
      { GlobalIDLinkSite: tree, 'Feature Reference': 'a' },
      { GlobalIDLinkSite: tree, 'Feature Reference': 'b' },
    ]),
  )

  expect(
    finished(result).rows.map((row) => [row['Tree ID'], row['OBJECTID'], row['Tree Species']]),
  ).toEqual([
    ['TBC', 9, 'Ash'],
    ['TBC', 9, 'Ash'],
    ['TBC', 10, 'Oak'],
    ['TBC', 10, 'Oak'],
    ['TBC', null, 'Elm'],
    ['TBC', null, 'Elm'],
    ['TBC', '<Null>', 'Yew'],
    ['TBC', '<Null>', 'Yew'],
  ])
})

test('orders OBJECTIDs written as text by their number', async () => {
  const result = await processRows(
    ['10', '9', '101'].map((id) => ({ OBJECTID: id, GlobalID: `tree-${id}` })),
    ['10', '9', '101'].map((id) => ({ GlobalIDLinkSite: `tree-${id}`, 'Feature Reference': 'a' })),
  )

  expect(finished(result).rows.map((row) => row['OBJECTID'])).toEqual(['9', '10', '101'])
})

test("orders each tree's rows by Feature Reference, with aa after z and blanks last", async () => {
  expect(await orderOfFeatures(['ab', null, 'b', 'aa', 'z', '<Null>', 'a'])).toEqual([
    'a',
    'b',
    'z',
    'aa',
    'ab',
    null,
    '<Null>',
  ])
})

test('orders Feature References whatever their case, and by any number after the letter', async () => {
  expect(await orderOfFeatures(['C', 'b', 'a10', 'A2', 'a'])).toEqual(['a', 'A2', 'a10', 'b', 'C'])
})
