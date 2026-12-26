import { expect, test } from 'vitest'
import type { MadeUpRow } from '../samples/files.ts'
import type { OutputRow } from '../src/pipeline/outputRows.ts'
import { finished, processRowsAsGiven, stopped } from './survey.ts'

/** Processes trees that each have one PRF, so that each gives one row, with no coordinates added. */
export async function processTrees(trees: MadeUpRow[]) {
  return processRowsAsGiven(
    trees.map((tree, index) => ({ OBJECTID: index + 1, GlobalID: `tree-${index + 1}`, ...tree })),
    trees.map((_, index) => ({ GlobalIDLinkSite: `tree-${index + 1}`, 'Feature Reference': 'a' })),
  )
}

/**
 * Public landmarks whose grid reference and easting/northing are both published:
 * - portal.historicenvironment.scot, by its SM number ("NGR" and "Coordinates")
 * - britishlistedbuildings.co.uk, by its number ("Listing NGR" and "OS Eastings/Northings"),
 *   which republishes Historic England's list
 */
const PUBLISHED_REFERENCES = [
  ['Round Island Lighthouse, Scilly (101219178)', 90186, 17708, 'SV9018617708'],
  ['The Day Mark, Scilly (101141204)', 94186, 16093, 'SV9418616093'],
  ['North Foreland Lighthouse, Kent (101222802)', 639859, 169619, 'TR3985969619'],
  ['Cromer Lighthouse, Norfolk (101171781)', 623036, 341509, 'TG2303641509'],
  ['Threave Castle, Galloway (SM90301)', 273967, 562254, 'NX7396762254'],
  ['Edinburgh Castle (SM90130)', 325183, 673539, 'NT2518373539'],
  ['Stirling Castle (SM90291)', 278992, 694068, 'NS7899294068'],
  ['Airigh Shamhraidh, Lochaber (SM5679)', 184185, 749358, 'NM8418549358'],
  ['Calanais Standing Stones, Lewis (SM90054)', 121301, 932992, 'NB2130132992'],
  ['Ring of Brogar, Orkney (SM90042)', 329481, 1013296, 'HY2948113296'],
  ['Jarlshof, Shetland (SM90174)', 439804, 1109568, 'HU3980409568'],
  ['Muness Castle, Unst (SM90224)', 462935, 1201141, 'HP6293501141'],
  ['Skaw radar station, Unst (SM13097)', 466630, 1215405, 'HP6663015405'],
] as const

test('gives the published grid reference of landmarks from Scilly to Shetland', async () => {
  const result = await processTrees(
    PUBLISHED_REFERENCES.map(([, Easting, Northing]) => ({ Easting, Northing })),
  )

  const positions = finished(result).rows.map(({ X, Y, OSGR }) => [X, Y, OSGR])
  expect(positions).toEqual(PUBLISHED_REFERENCES.map(([, ...position]) => position))
})

/**
 * The 100 km squares as drawn in the Ordnance Survey factsheet "Using the National Grid" (2016),
 * north at the top and Scilly's SV at the bottom left. Dots are squares it leaves unnamed.
 */
const OS_FACTSHEET_CHART = `
  ..  ..  ..  HO  HP  ..  ..
  ..  ..  ..  HT  HU  ..  ..
  ..  HW  HX  HY  HZ  ..  ..
  NA  NB  NC  ND  NE  ..  ..
  NF  NG  NH  NJ  NK  ..  ..
  NL  NM  NN  NO  NP  ..  ..
  ..  NR  NS  NT  NU  ..  ..
  ..  NW  NX  NY  NZ  OV  ..
  ..  ..  SC  SD  SE  TA  ..
  ..  ..  SH  SJ  SK  TF  TG
  ..  SM  SN  SO  SP  TL  TM
  ..  SR  SS  ST  SU  TQ  TR
  SV  SW  SX  SY  SZ  TV  ..`

test('uses the letters of every 100 km square on the Ordnance Survey chart', async () => {
  const chart = OS_FACTSHEET_CHART.trim().split('\n').toReversed()
  const squares = chart.flatMap((line, row) =>
    line
      .trim()
      .split(/\s+/)
      .map((letters, column) => ({ letters, Easting: column * 100_000 + 7, Northing: row * 100_000 + 50_000 }))
      .filter(({ letters }) => letters !== '..'),
  )

  const result = await processTrees(squares.map(({ Easting, Northing }) => ({ Easting, Northing })))

  expect(squares).toHaveLength(59)
  expect(finished(result).rows.map(({ OSGR }) => OSGR)).toEqual(
    squares.map(({ letters }) => `${letters}0000750000`),
  )
})

test('names the metre square a tree is in, so decimals are cut off and never rounded up', async () => {
  const result = await processTrees([{ Easting: 325183.999, Northing: 699999.999 }])

  expect(finished(result).rows).toMatchObject([
    { X: 325183.999, Y: 699999.999, OSGR: 'NT2518399999' },
  ])
})

test.each([
  ['Easting', 'Northing'],
  ['EAST', 'north *'],
  ['E', 'N'],
  ['X', 'Y'],
  ['X cord', 'Y cord'],
  ['X coord', 'Y coord'],
  ['X_Coords *', 'Y_Coords *'],
  ['X coordinate', 'Y coordinate'],
  ['Xcoordinates', 'Ycoordinates'],
  ['POINT_X', 'POINT_Y'],
])('recognises coordinates headed %s and %s, and says it used them', async (across, up) => {
  const result = await processTrees([{ [across]: 325183, [up]: 673539 }])

  expect(finished(result).rows).toMatchObject([{ X: 325183, Y: 673539, OSGR: 'NT2518373539' }])
  expect(finished(result).notices).toContain(
    `Tree positions come from the ${across} and ${up} columns.`,
  )
  expect(finished(result).columnsNotFound).not.toContain('Easting')
  expect(finished(result).columnsNotFound).not.toContain('X')
})

test('uses Easting/Northing when the file has X/Y as well', async () => {
  const result = await processTrees([{ X: 273967, Y: 562254, Easting: 325183, Northing: 673539 }])

  expect(finished(result).rows).toMatchObject([{ X: 325183, Y: 673539, OSGR: 'NT2518373539' }])
  expect(finished(result).notices).toContain(
    'Tree positions come from the Easting and Northing columns.',
  )
})

test('uses X/Y when the file has an Easting column but no Northing', async () => {
  const result = await processTrees([{ Easting: 325183, X: 273967, Y: 562254 }])

  expect(finished(result).rows).toMatchObject([{ X: 273967, Y: 562254 }])
  expect(finished(result).notices).toContain('Tree positions come from the X and Y columns.')
})

test('uses X/Y for a tree with a blank Easting or Northing, without flagging it', async () => {
  const xy = { X: 273967, Y: 562254 }
  const result = await processTrees([
    { Easting: 325183, Northing: 673539, ...xy },
    { Easting: null, Northing: 673539, ...xy },
    { Easting: 325183, Northing: '<Null>', ...xy },
  ])

  const { rows, flagGroups, notices } = finished(result)
  expect(rows.map(({ X, Y, OSGR }) => [X, Y, OSGR])).toEqual([
    [325183, 673539, 'NT2518373539'],
    [273967, 562254, 'NX7396762254'],
    [273967, 562254, 'NX7396762254'],
  ])
  expect(flagGroups.map(({ type }) => type)).not.toContainEqual(expect.stringMatching(/coordinate|GB/))
  expect(notices).toContain(
    'Tree positions come from the Easting and Northing columns. 2 trees without them use the X and Y columns instead.',
  )
})

test.each([
  ['325183', '673539'],
  [' 325 183 ', '673 539'],
  ['325\u00a0183', '673\u202f539'],
  ['325,183', '673,539'],
  ['325,183.0', '673539.00'],
])('reads coordinates written as text: "%s", "%s"', async (Easting, Northing) => {
  const result = await processTrees([{ Easting, Northing }])

  expect(finished(result).rows).toMatchObject([{ X: 325183, Y: 673539, OSGR: 'NT2518373539' }])
})

test('stops when the file has no pair of coordinate columns, and lists the headings it found', async () => {
  const result = await processTrees([{ Easting: 325183, Y: 673539, Latitude: 55.9 }])

  expect(stopped(result)).toEqual([
    'trees.xlsx has no pair of coordinate columns, which say where the trees are in British National Grid. Choose the right columns. Headings found: OBJECTID, GlobalID, Easting, Y, Latitude.',
  ])
})

/** What a row says about its position, and any flags about it. */
function placeOf(row: OutputRow) {
  const { X, Y, OSGR } = row
  const flags = String(row['Missing information']).split('; ')
  return [X, Y, OSGR, flags.filter((flag) => /coordinates|outside of GB/i.test(flag))]
}

const EDINBURGH = { Easting: 325183, Northing: 673539 }
const FOUND = [325183, 673539, 'NT2518373539', []]
const OUTSIDE = 'N/A - tree outside of GB'
const MISSING = 'N/A - missing coordinates'

test('flags a tree outside the National Grid area, and keeps its row', async () => {
  const result = await processTrees([
    EDINBURGH,
    { Easting: 700000, Northing: 300000 },
    { Easting: 400000, Northing: 1300000 },
    { Easting: -1, Northing: 300000 },
    { Easting: 400000, Northing: '-0.5' },
  ])

  const flag = 'Tree outside of GB: recorded at'
  expect(finished(result).rows.map(placeOf)).toEqual([
    FOUND,
    [OUTSIDE, OUTSIDE, OUTSIDE, [`${flag} 700000, 300000`]],
    [OUTSIDE, OUTSIDE, OUTSIDE, [`${flag} 400000, 1300000`]],
    [OUTSIDE, OUTSIDE, OUTSIDE, [`${flag} -1, 300000`]],
    [OUTSIDE, OUTSIDE, OUTSIDE, [`${flag} 400000, -0.5`]],
  ])
  expect(finished(result).flagGroups).toContainEqual({
    type: 'Tree outside of GB',
    rows: 4,
    trees: ['2', '3', '4', '5'].map((objectId) => expect.objectContaining({ objectId, proposedTreeId: 'TBC' })),
  })
})

test('accepts the first and last metre of the National Grid area', async () => {
  const result = await processTrees([
    { Easting: 0, Northing: 1299999 },
    { Easting: 699999, Northing: 0 },
  ])

  expect(finished(result).rows).toMatchObject([
    { X: 0, Y: 1299999 },
    { X: 699999, Y: 0 },
  ])
})

test('flags a tree with no coordinates, and keeps all of its PRFs', async () => {
  const result = await processRowsAsGiven(
    [
      { GlobalID: 'tree-oak', Easting: null, Northing: 673539, X: '<Null>', Y: null },
      { GlobalID: 'tree-ash', ...EDINBURGH, X: null, Y: null },
    ],
    [
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' },
      { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'b' },
      { GlobalIDLinkSite: 'tree-ash', 'Feature Reference': 'a' },
    ],
  )

  const { rows } = finished(result)
  const missing = [MISSING, MISSING, MISSING, ['Missing coordinates']]
  expect(rows.map(placeOf)).toEqual(expect.arrayContaining([missing, missing, FOUND]))
  expect(rows).toHaveLength(3)
})

test('flags coordinates that are not numbers, and says what was typed', async () => {
  const result = await processTrees([EDINBURGH, { Easting: 'by the gate', Northing: 673539 }])

  expect(finished(result).rows.map(placeOf)).toEqual([
    FOUND,
    [MISSING, MISSING, MISSING, ["Coordinates can't be read: by the gate, 673539"]],
  ])
})

test('says so when it uses X/Y because the Easting or Northing is not a number', async () => {
  const xy = { X: 325183, Y: 673539 }
  const result = await processTrees([
    { ...EDINBURGH, ...xy },
    { Easting: '32518?', Northing: 673539, ...xy },
  ])

  expect(finished(result).rows.map(placeOf)).toEqual([
    FOUND,
    [325183, 673539, 'NT2518373539', ["Coordinates can't be read: 32518?, 673539, so X and Y used"]],
  ])
})

test('only flags the tree when one row has latitude/longitude or zeros', async () => {
  const result = await processTrees([
    EDINBURGH,
    { Easting: 0.57, Northing: 52.3 },
    { Easting: 0, Northing: 0 },
    EDINBURGH,
    EDINBURGH,
  ])

  expect(finished(result).rows.map(placeOf)).toEqual(
    expect.arrayContaining([
      [OUTSIDE, OUTSIDE, OUTSIDE, ['Tree outside of GB: recorded at 0.57, 52.3']],
      [MISSING, MISSING, MISSING, ['Missing coordinates: recorded as 0, 0']],
    ]),
  )
})

test('uses X/Y for a tree at 0, 0, which some tools write for a blank', async () => {
  const result = await processTrees([
    { ...EDINBURGH, X: 325183, Y: 673539 },
    { Easting: 0, Northing: '0.0', X: 325183, Y: 673539 },
  ])

  expect(finished(result).rows.map(placeOf)).toEqual([FOUND, FOUND])
  expect(finished(result).notices.join()).toContain('1 tree without them uses the X and Y columns')
})

/** The part of the flags about how far apart the two pairs are. */
function distanceFlag(row: OutputRow) {
  return /The position in [^;]*/.exec(String(row['Missing information']))?.[0] ?? null
}

test('flags a tree whose Easting/Northing and X/Y are more than 100 m apart, with the distance', async () => {
  const result = await processTrees([
    { ...EDINBURGH, X: 325183, Y: 673439 },
    { ...EDINBURGH, X: 325183, Y: 673438 },
    { ...EDINBURGH, X: 325183, Y: 633539 },
    { ...EDINBURGH, X: 324783, Y: '673,239' },
  ])

  const { rows, flagGroups } = finished(result)
  expect(rows.map(distanceFlag)).toEqual([
    null,
    'The position in Easting and Northing is 101 m from the one in X and Y, so check which is right',
    'The position in Easting and Northing is 40 km from the one in X and Y, so check which is right',
    'The position in Easting and Northing is 500 m from the one in X and Y, so check which is right',
  ])
  expect(rows[1]).toMatchObject({ X: 325183, Y: 673539 })
  expect(flagGroups).toContainEqual({
    type: 'The two positions differ',
    rows: 3,
    trees: ['2', '3', '4'].map((objectId) => expect.objectContaining({ objectId })),
  })
})

test('compares the two positions only when X/Y can be a place in GB', async () => {
  const result = await processTrees([
    { ...EDINBURGH, X: -3.2, Y: 55.949 },
    { ...EDINBURGH, X: -355800, Y: 7547000 },
    { ...EDINBURGH, X: 0, Y: 0 },
    { ...EDINBURGH, X: 'by the gate', Y: 673539 },
  ])

  expect(finished(result).rows.map(distanceFlag)).toEqual([null, null, null, null])
})

test('stops when the coordinates are latitude/longitude, even if a few trees are fine or blank', async () => {
  const degrees = [
    { X: -3.2, Y: 55.949 },
    { X: 0.57, Y: '52.3' },
    { X: '-3.2°', Y: '55.949°' },
  ]
  const result = await processTrees([...degrees, { X: 325183, Y: 673539 }, { X: null, Y: null }])

  expect(stopped(result)).toEqual([
    'trees.xlsx: the X and Y columns look like latitude/longitude. British National Grid is needed, with positions in metres such as 400000, 300000. Export the trees again in British National Grid.',
  ])
})
