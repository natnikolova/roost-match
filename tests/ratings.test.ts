import { expect, test } from 'vitest'
import type { OutputColumn } from '../src/pipeline/outputRows.ts'
import type { SurveyResult } from '../src/processSurvey.ts'
import { finished, processRows } from './survey.ts'

/** A tree and a PRF with nothing missing, so that any flag comes from the ratings. */
const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak', DBH_cm: 85 }

function prfsRated(...ratings: (string | null)[]) {
  return ratings.map((rating, index) => ({
    GlobalIDLinkSite: 'tree-oak',
    'Feature Reference': 'abcdefgh'[index] ?? null,
    'Feature Description': 'Knot-hole',
    'Feature Height': 4,
    'Feature Orientation': 'S',
    GLTARoostSuitability: rating,
  }))
}

function column(result: SurveyResult, name: OutputColumn) {
  return finished(result).rows.map((row) => row[name])
}

test('shows each Feature PRF exactly as the surveyor recorded it', async () => {
  const result = await processRows([TREE], prfsRated('PRF-I', ' prf-m ', 'Moderate', '<Null>'))

  expect(column(result, 'Feature PRF')).toEqual(['PRF-I', ' prf-m ', 'Moderate', '<Null>'])
})

test.each([
  [['NONE', 'PRF-I'], 'PRF-I'],
  [['PRF-I', 'PRF-M', 'NONE'], 'PRF-M'],
  [['PRF-M', 'PRF', 'PRF-I'], 'PRF'],
  [['PRF', 'PRF-M', 'FAR'], 'FAR'],
  [['NONE', 'NONE'], 'NONE'],
])('rates a tree with features %j as %s on every row', async (ratings, expected) => {
  const result = await processRows([TREE], prfsRated(...ratings))

  expect(column(result, 'Indicative Tree PRF')).toEqual(ratings.map(() => expected))
})

test('compares ratings regardless of case and stray spaces', async () => {
  const result = await processRows([TREE], prfsRated('prf-i', ' Prf - m '))

  expect(column(result, 'Indicative Tree PRF')).toEqual(['PRF-M', 'PRF-M'])
})

test.each([
  ['PRF–M', 'PRF-M'],
  ['PRF — M', 'PRF-M'],
  ['PRF\u2011M', 'PRF-M'],
  ['PRF M', 'PRF-M'],
  ['PRFm', 'PRF-M'],
  ['PRF–I', 'PRF-I'],
  ['prf i', 'PRF-I'],
])('ranks %s as %s, but shows it as typed', async (typed, expected) => {
  const result = await processRows([TREE], prfsRated('NONE', typed))

  expect(column(result, 'Indicative Tree PRF')).toEqual([expected, expected])
  expect(column(result, 'Feature PRF')).toEqual(['NONE', typed])
  expect(column(result, 'Missing information')).toEqual([null, null])
})

test('does not guess what a rating that ends in a dash was going to say', async () => {
  const result = await processRows([TREE], prfsRated('PRF-'))

  expect(column(result, 'Indicative Tree PRF')).toEqual([null])
})

test('does not say that a tree rated FAR may be too low, because nothing ranks higher', async () => {
  const result = await processRows([TREE], prfsRated('FAR', null))

  expect(column(result, 'Missing information')).toEqual([null, 'Feature PRF missing'])
})

test("flags every row of a tree whose own rating differs from its features', with that rating", async () => {
  const result = await processRows([{ ...TREE, PRARoostPotential: 'PRF-I' }], prfsRated('PRF-M', 'NONE'))

  const flag = 'Rating typed on the tree differs: "PRF-I"'
  expect(column(result, 'Missing information')).toEqual([flag, flag])
  expect(column(result, 'Indicative Tree PRF')).toEqual(['PRF-M', 'PRF-M'])
  expect(finished(result).flagGroups).toMatchObject([
    { type: 'Rating typed on the tree differs', rows: 2, trees: [{ objectId: '7' }] },
  ])
})

test.each([null, '<Null>', ' ', 'prf-m '])('does not flag a tree whose own rating is %j', async (ownRating) => {
  const result = await processRows([{ ...TREE, PRARoostPotential: ownRating }], prfsRated('PRF-M'))

  expect(column(result, 'Missing information')).toEqual([null])
})

test('flags an unrecognised rating, which does not decide the rating of the tree', async () => {
  const result = await processRows([TREE], prfsRated('Moderate', 'PRF-I', null))

  expect(column(result, 'Indicative Tree PRF')).toEqual(['PRF-I', 'PRF-I', 'PRF-I'])
  const tooLow =
    'Indicative Tree PRF may be too low, because a Feature PRF is missing or not recognised'
  expect(column(result, 'Missing information')).toEqual([
    `${tooLow}; Feature PRF not recognised: "Moderate"`,
    tooLow,
    `${tooLow}; Feature PRF missing`,
  ])
})

test('says so when no feature of a tree has a recognised rating, instead of guessing', async () => {
  const result = await processRows(
    [{ ...TREE, PRARoostPotential: 'PRF-M' }, { ...TREE, OBJECTID: 8, GlobalID: 'tree-ash' }],
    [...prfsRated('Moderate', null), { ...prfsRated(null)[0], GlobalIDLinkSite: 'tree-ash' }],
  )

  expect(column(result, 'Indicative Tree PRF')).toEqual([null, null, null])
  expect(column(result, 'Missing information')).toEqual([
    'No recognised Feature PRF to rate the tree by; Rating typed on the tree differs: "PRF-M"; Feature PRF not recognised: "Moderate"',
    'No recognised Feature PRF to rate the tree by; Rating typed on the tree differs: "PRF-M"; Feature PRF missing',
    'No recognised Feature PRF to rate the tree by; Feature PRF missing',
  ])
})

test('shows the rating typed on the tree when neither it nor any Feature PRF is recognised', async () => {
  const result = await processRows([{ ...TREE, PRARoostPotential: 'Low' }], prfsRated(null))

  expect(column(result, 'Missing information')).toEqual([
    'No recognised Feature PRF to rate the tree by; Rating typed on the tree differs: "Low"; Feature PRF missing',
  ])
})
