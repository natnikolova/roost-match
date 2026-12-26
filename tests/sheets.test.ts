import { expect, test } from 'vitest'
import { processSurvey } from '../src/processSurvey.ts'
import { csvOf, workbookOf, type MadeUpSheet } from './madeUpFiles.ts'
import { finished, stopped } from './survey.ts'

const SOMEWHERE = { Easting: 400000, Northing: 300000 }
const OAK: MadeUpSheet = { sheet: 'Trees', rows: [{ GlobalID: 'tree-oak', 'Tree Species': 'Oak', ...SOMEWHERE }] }
const ASH: MadeUpSheet = { sheet: 'Site B', rows: [{ GlobalID: 'tree-ash', 'Tree Species': 'Ash', ...SOMEWHERE }] }
const COVER: MadeUpSheet = { sheet: 'Read me', rows: [{ 'Made for GLTA': 'Invented' }] }

const process = async (...sheets: MadeUpSheet[]) =>
  processSurvey({
    trees: await workbookOf('trees.xlsx', sheets),
    prfs: csvOf('prfs.csv', 'GlobalIDLinkSite,Feature Reference\r\ntree-oak,a\r\n'),
  })

test('reads the one sheet with the needed headings, and names it', async () => {
  const result = await process(COVER, OAK)

  expect(finished(result).rows).toMatchObject([{ 'Tree Species': 'Oak' }])
  expect(finished(result).notices).toContain(
    'trees.xlsx has several sheets. Only the sheet “Trees” was read, because the others don’t have the needed headings.',
  )
})

test.each(['hidden', 'veryHidden'] as const)('ignores a sheet that is %s, without a notice', async (state) => {
  const result = await process({ ...ASH, state }, OAK)

  expect(finished(result).rows).toMatchObject([{ 'Tree Species': 'Oak' }])
  expect(finished(result).notices.join()).not.toContain('sheet')
})

test('says nothing about other sheets that are empty', async () => {
  const result = await process({ sheet: 'Sheet1', rows: [] }, OAK, { sheet: 'Sheet3', rows: [] })

  expect(finished(result).rows).toMatchObject([{ 'Tree Species': 'Oak' }])
  expect(finished(result).notices.join()).not.toContain('sheet')
})

test('stops when several sheets have the needed headings, and names them', async () => {
  expect(stopped(await process(COVER, OAK, ASH))).toEqual([
    'trees.xlsx has data on several sheets: Trees and Site B. One file needs one sheet, so save the right one as its own file and select that. If you need them all, put their rows on one sheet.',
  ])
})

test('lets columns be picked from a sheet when none has the needed headings', async () => {
  const unusual = [{ 'Unique code': 'tree-oak', 'Tree Species': 'Oak', OBJECTID: 7, ...SOMEWHERE }]
  const result = await process(COVER, { sheet: 'Trees', rows: unusual })

  expect(stopped(result)).toEqual([expect.stringMatching(/^trees\.xlsx \(sheet “Trees”\) has no GlobalID column/)])
  expect(result.columnsToPick[0]?.columns.map(({ name }) => name)).toContain('Unique code')
})

test('reads the first sheet with data when no sheet has a known heading', async () => {
  const result = await process(COVER, { sheet: 'More', rows: [{ Remarks: 'Invented' }] })

  expect(stopped(result)[0]).toContain('trees.xlsx (sheet “Read me”) has no GlobalID column')
})

test('says so when only hidden sheets hold data', async () => {
  const result = await process({ sheet: 'Sheet1', rows: [] }, { ...OAK, state: 'hidden' })

  expect(stopped(result)).toEqual([
    'trees.xlsx has nothing on the sheets that are shown, only on hidden ones. Unhide the right sheet in Excel, save the file and select it again.',
  ])
})
