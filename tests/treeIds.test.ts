import { expect, test } from 'vitest'
import { finished, processRows } from './survey.ts'

/** One made-up tree per Tree ID, with OBJECTIDs from 101 and one PRF each. */
async function processTreeIds(treeIds: (string | number | null)[], heading = 'Tree ID') {
  const result = await processRows(
    treeIds.map((treeId, index) => ({ OBJECTID: 101 + index, GlobalID: `tree-${index}`, [heading]: treeId })),
    treeIds.map((_, index) => ({ GlobalIDLinkSite: `tree-${index}`, 'Feature Reference': 'a' })),
  )
  const { rows, columnsNotFound, ...survey } = finished(result)
  const notices = survey.notices.filter((notice) => !notice.startsWith('Tree positions'))
  return { treeIds: rows.map((row) => row['Tree ID']), rows, notices, columnsNotFound }
}

test.each([
  ['numbers', [1, 2, 3]],
  ['numbers as text', ['1', '2', '3']],
  ['a prefix', ['T1', 'T2', 'T3']],
  ['a prefix and padding', ['T01', 'T02', 'T03']],
  ['a longer prefix', ['Tree 1', 'Tree 2', 'Tree 3']],
  ['a prefix typed with different capitals and spaces', ['t1', 'T 2', 'T3']],
])('uses Tree IDs as recorded when they are unique, with %s', async (_, recorded) => {
  const { treeIds, notices } = await processTreeIds(recorded)

  expect(treeIds).toEqual(recorded)
  expect(notices).toEqual([])
})

test.each(['TreeNo', 'Tree No *', 'Tree No.', 'Tree Number', 'TreeRef', 'Tree Reference', 'tree_id'])(
  'finds Tree IDs under the heading %s',
  async (heading) => {
    expect((await processTreeIds(['T1', 'T2'], heading)).treeIds).toEqual(['T1', 'T2'])
  },
)

test('shows every tree as TBC when the file has no Tree ID column, and says so', async () => {
  const { treeIds, notices, columnsNotFound } = await processTreeIds(['T1', 'T2'], 'Tree No Helper')

  expect(treeIds).toEqual(['TBC', 'TBC'])
  expect(notices).toEqual([
    'Every Tree ID is TBC and rows are in OBJECTID order, because in the tree file there is no Tree ID column.',
  ])
  expect(columnsNotFound).not.toContain('Tree ID')
})

test('ignores the Tree No Helper column when there is a TreeNo', async () => {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: 'tree-oak', 'Tree No Helper': 12, TreeNo: 'T1' }],
    [{ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' }],
  )

  expect(finished(result).rows).toMatchObject([{ 'Tree ID': 'T1' }])
})

const TBC_BECAUSE = 'Every Tree ID is TBC and rows are in OBJECTID order, because in the tree file '

test.each([
  ['a blank', ['T1', null, 'T3'], 'row 3 has no Tree ID.'],
  ['<Null>', ['T1', '<Null>', 'T3'], 'row 3 has no Tree ID.'],
  ['spaces alone', ['T1', '  ', null], 'rows 3 and 4 have no Tree ID.'],
  ['nothing but blanks', [null, '<Null>'], 'the Tree ID column is empty.'],
  ['a question mark', ['T1', '?', 'T3'], 'row 3 is not numbered from 1 up (?).'],
  ['a doubtful number', ['T1', 'T2?', 'T3'], 'row 3 is not numbered from 1 up (T2?).'],
  ['0', [0, 1, 'T0'], 'rows 2 and 4 are not numbered from 1 up (0 and T0).'],
  ['negatives and decimals', [1, -2, 3.5], 'rows 3 and 4 are not numbered from 1 up (-2 and 3.5).'],
  ['a letter after the number', ['T1', 'T1a'], 'row 3 is not numbered from 1 up (T1a).'],
  ['a repeat', ['T1', 'T2', 'T1'], 'rows 2 and 4 have the same number (1).'],
  ['a repeat written differently', ['T1', 'T01', 'T2', 'T2'], 'rows 2 and 3 have the same number (1); rows 4 and 5 have the same number (2).'],
  ['different prefixes', ['T1', 'S2', 'T3', 4], 'the prefixes differ (T1, S2 and 4).'],
  ['several reasons at once', ['T1', null, '?', 'S1'], 'row 3 has no Tree ID; row 4 is not numbered from 1 up (?); rows 2 and 5 have the same number (1); the prefixes differ (T1 and S1).'],
])('turns every Tree ID to TBC for %s', async (_, recorded, reason) => {
  const { treeIds, notices } = await processTreeIds(recorded)

  expect(treeIds).toEqual(recorded.map(() => 'TBC'))
  expect(notices).toEqual([TBC_BECAUSE + reason])
})

test('keeps the reasons short when many trees are affected', async () => {
  const blanks = Array.from({ length: 30 }, () => null)
  const doubtful = Array.from({ length: 12 }, () => '?')
  const repeats = Array.from({ length: 40 }, (_, index) => 1 + (index % 20))

  const { notices } = await processTreeIds([...blanks, ...doubtful, ...repeats])

  expect(notices).toEqual([
    TBC_BECAUSE +
      'rows 2, 3, 4, 5, 6 and 25 more have no Tree ID; ' +
      'rows 32, 33, 34, 35, 36 and 7 more are not numbered from 1 up (?); ' +
      'rows 44 and 64 have the same number (1); ' +
      'rows 45 and 65 have the same number (2); ' +
      'rows 46 and 66 have the same number (3); ' +
      '17 more numbers are repeated.',
  ])
})

test('allows gaps in the sequence and lists the missing numbers', async () => {
  const { treeIds, notices } = await processTreeIds(['T09', 'T02', 'T04', 'T05'])

  expect(treeIds).toEqual(expect.arrayContaining(['T02', 'T04', 'T05', 'T09']))
  expect(notices).toEqual([
    'The Tree IDs skip 5 numbers: 1, 3 and 6–8. Check that no trees are missing from the tree file.',
  ])
})

test('says it simply when one number is missing', async () => {
  const { notices } = await processTreeIds([1, 3])

  expect(notices).toEqual([
    'The Tree IDs skip 1 number: 2. Check that no trees are missing from the tree file.',
  ])
})

test('keeps the missing numbers short when there are many', async () => {
  const everyThird = Array.from({ length: 40 }, (_, index) => 1 + index * 3)

  const { notices } = await processTreeIds([...everyThird, 2_000_000])

  expect(notices).toEqual([
    'The Tree IDs skip 1,999,959 numbers: 2–3, 5–6, 8–9, 11–12, 14–15, 17–18, 20–21, 23–24, 26–27, 29–30 and 1,999,939 more. Check that no trees are missing from the tree file.',
  ])
})
