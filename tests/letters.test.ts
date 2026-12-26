import { expect, test } from 'vitest'
import { madeUpCsvFile, type MadeUpRow } from '../samples/files.ts'
import { processSurvey, type SurveyResult } from '../src/processSurvey.ts'
import { finished, processRows } from './survey.ts'

/** A tree and a PRF with nothing missing, so that any flag comes from the letters. */
const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak', DBH_cm: 85 }
const PRF = {
  GlobalIDLinkSite: 'tree-oak',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
}

/** Each PRF's description, which says which one it is, with its finished letter. */
function letters(result: SurveyResult) {
  return Object.fromEntries(
    finished(result).rows.map((row) => [row['Feature Description'], row['Feature Reference']]),
  )
}

function flags(result: SurveyResult) {
  return Object.fromEntries(
    finished(result).rows.map((row) => [row['Feature Description'], row['Missing information']]),
  )
}

test('re-letters a tree with repeated letters by current letter, then date recorded', async () => {
  const result = await processRows(
    [TREE],
    [
      { ...PRF, FeatRef: 'b', FeatDescription: 'Wound', CreateDate: new Date('2026-03-02T09:00:00Z') },
      { ...PRF, FeatRef: 'a', FeatDescription: 'Late knot-hole', CreateDate: new Date('2026-03-02T10:30:00Z') },
      { ...PRF, FeatRef: 'a', FeatDescription: 'Early knot-hole', CreateDate: new Date('2026-03-02T09:30:00Z') },
    ],
  )

  expect(letters(result)).toEqual({ 'Early knot-hole': 'a', 'Late knot-hole': 'b', Wound: 'c' })
  expect(flags(result)).toEqual({
    'Early knot-hole': null,
    'Late knot-hole': 'Feature Reference changed from "a"',
    Wound: 'Feature Reference changed from "b"',
  })
})

test('orders repeated letters recorded at the same time by OBJECTID', async () => {
  const recorded = { FeatRef: 'a', CreateDate: new Date('2026-03-02T09:00:00Z') }
  const result = await processRows(
    [TREE],
    [
      { ...PRF, ...recorded, OBJECTID: 10, FeatDescription: 'Tenth' },
      { ...PRF, ...recorded, OBJECTID: 9, FeatDescription: 'Ninth' },
      { ...PRF, ...recorded, OBJECTID: 101, FeatDescription: 'Hundred and first' },
    ],
  )

  expect(letters(result)).toEqual({ Ninth: 'a', Tenth: 'b', 'Hundred and first': 'c' })
})

test("orders a repeated letter by OBJECTID alone when one of its dates can't be read", async () => {
  const result = await processRows(
    [TREE],
    [
      { ...PRF, FeatRef: 'a', OBJECTID: 3, CreateDate: '2026-03-01', FeatDescription: 'Third' },
      { ...PRF, FeatRef: 'a', OBJECTID: 2, CreateDate: 'last Tuesday', FeatDescription: 'Second' },
      { ...PRF, FeatRef: 'a', OBJECTID: 1, CreateDate: '2026-03-02', FeatDescription: 'First' },
    ],
  )

  expect(letters(result)).toEqual({ First: 'a', Second: 'b', Third: 'c' })
})

test.each([
  ['day first', '09/03/2026 14:05', '10/02/2026 09:00'],
  ['month first with AM and PM', '3/14/2026 1:05:09 PM', '3/14/2026 11:30:00 AM'],
  ['month first, as another date in the file shows', '4/3/2026 9:00:00 AM', '3/14/2026 9:00:00 AM'],
])('reads CSV dates written %s', async (_, later, earlier) => {
  const prfs: MadeUpRow[] = [
    { ...PRF, FeatRef: 'a', OBJECTID: 1, CreateDate: later, FeatDescription: 'Later' },
    { ...PRF, FeatRef: 'a', OBJECTID: 2, CreateDate: earlier, FeatDescription: 'Earlier' },
  ]
  const result = await processSurvey({
    trees: madeUpCsvFile('trees.csv', [{ ...TREE, Easting: 400000, Northing: 300000 }]),
    prfs: madeUpCsvFile('prfs.csv', prfs),
  })

  expect(letters(result)).toEqual({ Earlier: 'a', Later: 'b' })
})

test('leaves trees without repeated letters alone, whatever their letters are', async () => {
  const result = await processRows(
    [TREE, { ...TREE, OBJECTID: 8, GlobalID: 'tree-ash' }],
    [
      { ...PRF, FeatRef: 'D', FeatDescription: 'Wound' },
      { ...PRF, FeatRef: 'b', FeatDescription: 'Knot-hole' },
      { ...PRF, GlobalIDLinkSite: 'tree-ash', FeatRef: 'b', FeatDescription: 'Tear-out' },
    ],
  )

  expect(letters(result)).toEqual({ Wound: 'D', 'Knot-hole': 'b', 'Tear-out': 'b' })
  expect(flags(result)).toEqual({ Wound: null, 'Knot-hole': null, 'Tear-out': null })
})

test('treats A and a as the same letter', async () => {
  const result = await processRows(
    [TREE],
    [
      { ...PRF, FeatRef: 'B', OBJECTID: 1, FeatDescription: 'Wound' },
      { ...PRF, FeatRef: 'a', OBJECTID: 2, FeatDescription: 'Knot-hole' },
      { ...PRF, FeatRef: ' A ', OBJECTID: 3, FeatDescription: 'Tear-out' },
    ],
  )

  expect(letters(result)).toEqual({ 'Knot-hole': 'a', 'Tear-out': 'b', Wound: 'c' })
  expect(flags(result)).toEqual({
    'Knot-hole': null,
    'Tear-out': 'Feature Reference changed from "A"',
    Wound: 'Feature Reference changed from "B"',
  })
})

test('gives a PRF without a letter the first one its tree has free, keeping the other letters', async () => {
  const result = await processRows(
    [TREE],
    [
      { ...PRF, FeatRef: null, OBJECTID: 2, FeatDescription: 'Tear-out' },
      { ...PRF, FeatRef: '<Null>', OBJECTID: 1, FeatDescription: 'Hazard beam' },
      { ...PRF, FeatRef: 'a', OBJECTID: 3, FeatDescription: 'Knot-hole' },
      { ...PRF, FeatRef: 'C', OBJECTID: 4, FeatDescription: 'Wound' },
    ],
  )

  expect(letters(result)).toEqual({ 'Knot-hole': 'a', 'Hazard beam': 'b', Wound: 'C', 'Tear-out': 'd' })
  expect(flags(result)).toEqual({
    'Knot-hole': null,
    'Hazard beam': 'Feature Reference was blank, so a letter was given',
    Wound: null,
    'Tear-out': 'Feature Reference was blank, so a letter was given',
  })
})

test('puts PRFs without a letter last when a tree is re-lettered', async () => {
  const result = await processRows(
    [TREE],
    [
      { ...PRF, FeatRef: null, FeatDescription: 'Tear-out' },
      { ...PRF, FeatRef: 'c', OBJECTID: 1, FeatDescription: 'Knot-hole' },
      { ...PRF, FeatRef: 'c', OBJECTID: 2, FeatDescription: 'Wound' },
    ],
  )

  expect(letters(result)).toEqual({ 'Knot-hole': 'a', Wound: 'b', 'Tear-out': 'c' })
})

test('letters on from z with aa, ab', async () => {
  const prfs = Array.from({ length: 28 }, (_, index) => ({
    ...PRF,
    FeatRef: 'a',
    OBJECTID: index + 1,
    FeatDescription: `Feature ${index + 1}`,
  }))
  const result = await processRows([TREE], prfs)

  expect(letters(result)).toMatchObject({ 'Feature 26': 'z', 'Feature 27': 'aa', 'Feature 28': 'ab' })
})

test('orders letters past z after z when re-lettering', async () => {
  const result = await processRows(
    [TREE],
    ['aa', 'z', 'b', 'b'].map((letter, index) => ({
      ...PRF,
      FeatRef: letter,
      OBJECTID: index,
      FeatDescription: `${letter} ${index}`,
    })),
  )

  expect(letters(result)).toEqual({ 'b 2': 'a', 'b 3': 'b', 'z 1': 'c', 'aa 0': 'd' })
})
