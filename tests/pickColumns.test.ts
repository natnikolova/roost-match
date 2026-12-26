import { expect, test } from 'vitest'
import { madeUpCsvFile, type MadeUpRow } from '../samples/files.ts'
import { madeUpSurveyFiles } from '../samples/survey.ts'
import { processSurvey } from '../src/processSurvey.ts'
import type { ColumnChoices, FileKind } from '../src/reading/columnsToPick.ts'
import { finished, processRowsAsGiven, stopped } from './survey.ts'

const EDINBURGH = { Easting: 325183, Northing: 673539 }

test('says which needed column is missing, and what the file has instead, with sample values', async () => {
  const result = await processRowsAsGiven(
    [
      { OBJECTID: 7, 'Unique code': 'tree-oak', Remarks: '<Null>', Empty: null, ...EDINBURGH },
      { OBJECTID: 8, 'Unique code': 'tree-ash', Remarks: 'Leaning', Empty: null, ...EDINBURGH },
      { OBJECTID: 9, 'Unique code': 'tree-elm', Remarks: 'Leaning', Empty: null, ...EDINBURGH },
      { OBJECTID: 10, 'Unique code': 'tree-yew', Remarks: 'Hollow', Empty: null, ...EDINBURGH },
    ],
    [{ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' }],
  )

  expect(stopped(result)).toEqual([expect.stringContaining('trees.xlsx has no GlobalID column')])
  const trees = result.columnsToPick.find(({ file }) => file === 'trees')
  expect(trees?.fields.filter(({ required }) => required)).toEqual([
    { field: 'globalId', label: 'GlobalID', required: true },
  ])
  expect(trees?.columns).toEqual([
    { column: 0, name: 'OBJECTID', samples: ['7', '8', '9'] },
    { column: 1, name: 'Unique code', samples: ['tree-oak', 'tree-ash', 'tree-elm'] },
    { column: 2, name: 'Remarks', samples: ['Leaning', 'Hollow'] },
    { column: 3, name: 'Empty', samples: [] },
    { column: 4, name: 'Easting', samples: ['325183'] },
    { column: 5, name: 'Northing', samples: ['673539'] },
  ])
})

/** Picks columns by hand the way the screen does: from those offered after a first look at the files. */
async function processWithPicks(
  trees: MadeUpRow[],
  prfs: MadeUpRow[],
  picks: { [File in FileKind]?: Partial<Record<keyof NonNullable<ColumnChoices[File]>, string>> },
) {
  const { columnsToPick } = await processRowsAsGiven(trees, prfs)
  const choicesIn = (file: FileKind) =>
    Object.fromEntries(
      Object.entries(picks[file] ?? {}).map(([field, name]) => {
        const toPick = columnsToPick.find((columns) => columns.file === file)
        if (!toPick?.fields.some((offered) => offered.field === field))
          throw new Error(`${field} can't be picked in the ${file} file`)
        const picked = toPick.columns.find((column) => column.name === name)
        if (!picked) throw new Error(`${name} isn't offered in the ${file} file`)
        return [field, picked.column]
      }),
    )
  return processRowsAsGiven(trees, prfs, { trees: choicesIn('trees'), prfs: choicesIn('prfs') })
}

test('matches trees to PRFs by the columns picked for GlobalID and GlobalIDLinkSite', async () => {
  const result = await processWithPicks(
    [
      { OBJECTID: 7, 'Unique code': 'tree-oak', 'Tree Species': 'Oak', ...EDINBURGH },
      { OBJECTID: 8, 'Unique code': 'tree-ash', 'Tree Species': 'Ash', ...EDINBURGH },
    ],
    [{ 'Belongs to': 'tree-ash', 'Feature Reference': 'a', 'Feature Description': 'Wound' }],
    { trees: { globalId: 'Unique code' }, prfs: { linkedTreeId: 'Belongs to' } },
  )

  expect(finished(result).totals).toMatchObject({ unmatchedPrfs: 0, treesWithoutPrfs: 1 })
  expect(finished(result).rows).toMatchObject([
    { 'Tree Species': 'Oak', 'Feature Description': 'See GLTA Notes' },
    { 'Tree Species': 'Ash', 'Feature Description': 'Wound' },
  ])
})

const ONE_PRF: MadeUpRow[] = [{ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' }]
const PAIR = { easting: 'Across', northing: 'Up' }

test('offers easting and northing as a pair, even when one of them was recognised', async () => {
  const trees = [{ OBJECTID: 7, GlobalID: 'tree-oak', Easting: 325183, Up: 673539 }]

  const { columnsToPick } = await processRowsAsGiven(trees, ONE_PRF)
  expect(columnsToPick[0]?.fields.filter(({ required }) => required)).toEqual([
    { field: 'easting', label: 'Easting (X)', required: true },
    { field: 'northing', label: 'Northing (Y)', required: true },
  ])

  const result = await processWithPicks(trees, ONE_PRF, {
    trees: { easting: 'Easting', northing: 'Up' },
  })
  expect(finished(result).rows).toMatchObject([{ X: 325183, Y: 673539, OSGR: 'NT2518373539' }])
  expect(finished(result).notices).toContain('Tree positions come from the Easting and Up columns.')
})

test('checks coordinates in picked columns the same way as in recognised ones', async () => {
  const result = await processWithPicks(
    [
      { GlobalID: 'tree-oak', OBJECTID: 1, Across: '325,183', Up: '673 539' },
      { GlobalID: 'tree-ash', OBJECTID: 2, Across: 700000, Up: 300000 },
      { GlobalID: 'tree-elm', OBJECTID: 3, Across: 'by the gate', Up: 673539 },
      { GlobalID: 'tree-yew', OBJECTID: 4, Across: null, Up: 673539 },
    ],
    ONE_PRF,
    { trees: PAIR },
  )

  const { rows, flagGroups } = finished(result)
  expect(rows.map(({ X, Y }) => [X, Y])).toEqual([
    [325183, 673539],
    ['N/A - tree outside of GB', 'N/A - tree outside of GB'],
    ['N/A - missing coordinates', 'N/A - missing coordinates'],
    ['N/A - missing coordinates', 'N/A - missing coordinates'],
  ])
  expect(flagGroups).toEqual(
    expect.arrayContaining([
      { type: 'Tree outside of GB', rows: 1, trees: [expect.objectContaining({ objectId: '2' })] },
      { type: "Coordinates can't be read", rows: 1, trees: [expect.objectContaining({ objectId: '3' })] },
      { type: 'Missing coordinates', rows: 1, trees: [expect.objectContaining({ objectId: '4' })] },
    ]),
  )
})

test('stops when the picked columns hold latitude/longitude, and lets other columns be picked', async () => {
  const result = await processWithPicks(
    [{ GlobalID: 'tree-oak', Across: -3.2, Up: 55.949, Metres1: 325183, Metres2: 673539 }],
    ONE_PRF,
    { trees: PAIR },
  )

  expect(stopped(result)).toEqual([
    'trees.xlsx: the Across and Up columns look like latitude/longitude. British National Grid is needed, with positions in metres such as 400000, 300000. Choose other columns, or export the trees again in British National Grid.',
  ])
  expect(result.columnsToPick[0]?.fields.map(({ field }) => field)).toEqual(
    expect.arrayContaining(['easting', 'northing']),
  )
})

test('stops when the same column is picked for both easting and northing', async () => {
  const result = await processWithPicks(
    [{ GlobalID: 'tree-oak', Across: 325183, Up: 673539 }],
    ONE_PRF,
    { trees: { easting: 'Up', northing: 'Up' } },
  )

  expect(stopped(result)).toEqual([
    'The Up column is chosen for both easting and northing. Choose a different column for one of them.',
  ])
})

test('needs both halves of the pair to be picked, even when one of them was recognised', async () => {
  const result = await processWithPicks(
    [{ GlobalID: 'tree-oak', Easting: 325183, Up: 673539 }],
    ONE_PRF,
    { trees: { northing: 'Up' } },
  )

  expect(stopped(result)).toEqual([expect.stringContaining('no pair of coordinate columns')])
})

test('fills in columns that can be left blank once they are picked, and offers them again', async () => {
  const trees = [
    { OBJECTID: 7, GlobalID: 'tree-oak', Label: 'T1', 'Trunk size': 85, 'Tree Species': 'Oak', ...EDINBURGH },
  ]
  const prfs = [
    { GlobalIDLinkSite: 'tree-oak', FeatRef: 'a', 'Which way': 'South', 'Feature PRF': 'PRF-I' },
  ]

  const before = finished(await processRowsAsGiven(trees, prfs))
  expect(before.rows).toMatchObject([{ 'Tree ID': 'TBC', DBH_cm: null, 'Feature Orientation': null }])

  const after = finished(
    await processWithPicks(trees, prfs, {
      trees: { treeId: 'Label', dbh: 'Trunk size' },
      prfs: { orientation: 'Which way' },
    }),
  )
  expect(after.rows).toMatchObject([
    { 'Tree ID': 'T1', DBH_cm: 85, 'Feature Orientation': 'South' },
  ])
  expect(after.notices).not.toContainEqual(expect.stringContaining('TBC'))
  expect(after.flagGroups.map(({ type }) => type)).not.toContain('DBH missing')
  expect(before.columnsNotFound).toEqual(expect.arrayContaining(['DBH_cm', 'Feature Orientation']))
  expect(after.columnsNotFound).not.toContain('DBH_cm')
  expect(after.columnsNotFound).not.toContain('Feature Orientation')
  expect(after.columnsToPick).toEqual(before.columnsToPick)
})

test('offers nothing to pick in a file whose columns were all recognised', async () => {
  const { trees, prfs } = await madeUpSurveyFiles()
  expect((await processSurvey({ trees, prfs })).columnsToPick).toEqual([])

  const result = await processSurvey({ trees, prfs: madeUpCsvFile('prfs.csv', ONE_PRF) })
  expect(result.columnsToPick.map(({ file }) => file)).toEqual(['prfs'])
})

test("never offers the tree file's own GlobalIDLinkSite, which links to something else", async () => {
  const { columnsToPick } = await processRowsAsGiven(
    [{ 'Unique code': 'tree-oak', 'GlobalIDLinkSite *': 'tree-ash', GlobalIDLinks: 'tree-ash', ...EDINBURGH }],
    ONE_PRF,
  )

  expect(columnsToPick[0]?.columns.map(({ name }) => name)).toEqual(['Unique code', 'Easting', 'Northing'])
})

test('names a column without a heading by its letter, and leaves it out if it is empty too', async () => {
  const headings = `${'Spare,'.repeat(25)}GlobalID,,,X,Y`
  const row = `${','.repeat(25)}tree-oak,Leaning,,325183,673539`
  const { columnsToPick } = await processSurvey({
    trees: { name: 'trees.csv', bytes: new TextEncoder().encode(`${headings}\r\n${row}\r\n`) },
    prfs: madeUpCsvFile('prfs.csv', ONE_PRF),
  })

  expect(columnsToPick[0]?.columns.slice(25)).toEqual([
    { column: 25, name: 'GlobalID', samples: ['tree-oak'] },
    { column: 26, name: 'Column AA (no heading)', samples: ['Leaning'] },
    { column: 28, name: 'X', samples: ['325183'] },
    { column: 29, name: 'Y', samples: ['673539'] },
  ])
})

test('suggests another column when the one picked for GlobalID repeats', async () => {
  const result = await processWithPicks(
    [
      { Site: 'Example Wood', ...EDINBURGH },
      { Site: 'Example Wood', ...EDINBURGH },
      { Site: 'Sample Copse', ...EDINBURGH },
      { Site: 'Sample Copse', ...EDINBURGH },
      { Site: 'Example Wood', ...EDINBURGH },
    ],
    ONE_PRF,
    { trees: { globalId: 'Site' } },
  )

  expect(stopped(result)).toEqual([
    'The Site column is chosen for GlobalID, but has the same value on more than one tree, such as rows 2 and 3 (Example Wood). Each tree needs its own GlobalID, so choose a different column, or correct the repeated trees.',
  ])
})

test("says what is switched off without the tree's own rating or a PRF date, and lets both be picked", async () => {
  const trees = [{ OBJECTID: 7, GlobalID: 'tree-oak', 'Potential typed': 'FAR', ...EDINBURGH }]
  const prfs = [
    { GlobalIDLinkSite: 'tree-oak', OBJECTID: 1, FeatRef: 'a', FeatDescription: 'Later', 'Feature PRF': 'PRF-I', Visited: '2026-03-02' },
    { GlobalIDLinkSite: 'tree-oak', OBJECTID: 2, FeatRef: 'a', FeatDescription: 'Earlier', 'Feature PRF': 'PRF-I', Visited: '2026-03-01' },
  ]
  const noRating =
    'trees.xlsx has no column for the rating typed on the tree. So it isn’t compared with the PRFs’ ratings, and a tree with no linked PRF has no rating.'
  const noDate =
    'prfs.xlsx has no column for the date recorded. So repeated Feature References are re-lettered in OBJECTID order, not by date.'

  const before = finished(await processRowsAsGiven(trees, prfs))
  expect(before.notices).toEqual(expect.arrayContaining([noRating, noDate]))
  expect(before.columnsNotFound.join()).not.toMatch(/PRA|Date/)

  const after = finished(
    await processWithPicks(trees, prfs, {
      trees: { ownRating: 'Potential typed' },
      prfs: { dateRecorded: 'Visited' },
    }),
  )
  expect(after.notices).not.toContain(noRating)
  expect(after.notices).not.toContain(noDate)
  expect(after.rows.map((row) => row['Feature Description'])).toEqual(['Earlier', 'Later'])
  expect(after.rows[0]?.['Missing information']).toContain('Rating typed on the tree differs: "FAR"')
  const labels = before.columnsToPick.flatMap(({ fields }) => fields.map(({ label }) => label))
  expect(labels).toEqual(expect.arrayContaining(['Rating typed on the tree', 'Date recorded']))
})
