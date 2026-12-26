import Papa from 'papaparse'
import readExcelFile from 'read-excel-file/universal-single-thread'
import { expect, test } from 'vitest'
import type { MadeUpRow } from '../samples/files.ts'
import { makeFile } from '../src/output/makeFile.ts'
import { saveToFolder } from '../src/output/saveToFolder.ts'
import { madeUpFolder } from './madeUpFolder.ts'
import { finished, processRows } from './survey.ts'

const DATE = new Date(2026, 2, 5, 23, 30)

const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', Project: 'Example Wood', DBH_cm: 85.5 }
const PRF = { GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a' }

/** The finished rows of one tree and its PRFs, with the given details. */
async function rowsWith(tree: MadeUpRow, ...prfs: MadeUpRow[]) {
  return finished(await processRows([{ ...TREE, ...tree }], prfs.map((prf) => ({ ...PRF, ...prf })))).rows
}

const text = (bytes: Uint8Array) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)

test('writes a CSV with the same rows and columns as the Excel file', async () => {
  const rows = await rowsWith(
    { 'Tree Species': 'Oak', Tree_safety_comment: '<Null>' },
    { 'Feature Height': 4, 'GLTA Notes': 'Café side, 2–3 m' },
    { 'Feature Height': 6.5, 'GLTA Notes': 'Says "hollow"\nabove the fork' },
  )

  const excel = await makeFile(rows, 'xlsx', DATE)
  const csv = await makeFile(rows, 'csv', DATE)

  const [sheet] = await readExcelFile(excel.bytes, { trim: false })
  const cellsAsText = sheet?.data.map((row) => row.map((cell) => String(cell ?? '')))
  expect(cellsAsText).toHaveLength(3)
  expect(Papa.parse(text(csv.bytes).slice(1)).data).toEqual(cellsAsText)
})

test('marks a CSV as UTF-8 and quotes commas, quotes and line breaks the way Excel expects', async () => {
  const rows = await rowsWith({ 'Tree Species': 'Oak, old', 'Tree Description': 'Says "hollow"\nat 2–3 m' }, {})

  const { bytes } = await makeFile(rows, 'csv', DATE)

  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
  expect(text(bytes)).toContain('\r\nExample Wood,TBC,T01,7,"Oak, old","Says ""hollow""\nat 2–3 m",85.5,')
})

test('keeps CSV text that Excel would run as a formula, behind an apostrophe', async () => {
  const notes = ['=1+1', '+ ivy', '- knot-hole, east', '-', '@ 3 m', ' =1+1', '\t=1+1', '3 m = low', "'quoted'"]
  const rows = await rowsWith({}, ...notes.map((note) => ({ 'GLTA Notes': note })))

  const { bytes } = await makeFile(rows, 'csv', DATE)

  const { data } = Papa.parse<Record<string, string>>(text(bytes).slice(1), { header: true })
  expect(data.map((row) => row['GLTA Notes'])).toEqual([
    "'=1+1",
    "'+ ivy",
    "'- knot-hole, east",
    "'-",
    "'@ 3 m",
    "' =1+1",
    "'\t=1+1",
    '3 m = low',
    "'quoted'",
  ])
})

test('keeps negative numbers in a CSV as plain numbers, even when they were stored as text', async () => {
  const rows = await rowsWith({ DBH_cm: -3 }, { 'Feature Height': '-1.50' })

  const { bytes } = await makeFile(rows, 'csv', DATE)

  const { data } = Papa.parse<Record<string, string>>(text(bytes).slice(1), { header: true })
  expect(data).toMatchObject([{ DBH_cm: '-3', 'Feature Height': '-1.50' }])
})

async function fileNameFor(...projects: (string | null)[]) {
  const trees = projects.map((project, index) => ({ GlobalID: `tree-${index}`, Project: project }))
  const prfs = projects.map((_, index) => ({ GlobalIDLinkSite: `tree-${index}`, FeatRef: 'a' }))
  return (await makeFile(finished(await processRows(trees, prfs)).rows, 'xlsx', DATE)).name
}

test('names the file after the project and the date', async () => {
  const rows = await rowsWith({}, {})

  expect((await makeFile(rows, 'xlsx', DATE)).name).toBe('All GLTA - Example Wood - 2026-03-05.xlsx')
  expect((await makeFile(rows, 'csv', DATE)).name).toBe('All GLTA - Example Wood - 2026-03-05.csv')
})

test('removes characters that are not allowed in file names', async () => {
  expect(await fileNameFor('A/B: "Mill\\Lane" <north>|*?\n[2]  Å wood')).toBe(
    'All GLTA - AB MillLane north 2 Å wood - 2026-03-05.xlsx',
  )
})

test('leaves the project out of the file name when no row has one', async () => {
  expect(await fileNameFor(null, ' ', '<Null>', '???')).toBe('All GLTA - 2026-03-05.xlsx')
})

test('uses the one project named, whatever its case, when other rows are blank', async () => {
  expect(await fileNameFor(null, 'Example Wood', 'example  wood ', '<Null>')).toBe(
    'All GLTA - Example Wood - 2026-03-05.xlsx',
  )
})

test('says so in the file name when the rows are from several projects', async () => {
  expect(await fileNameFor('Example Wood', 'Example Fen')).toBe(
    'All GLTA - Several projects - 2026-03-05.xlsx',
  )
})

test('shortens a very long project name, so that the file can be saved and opened', async () => {
  expect(await fileNameFor('Oak '.repeat(100))).toBe(
    `All GLTA - ${'Oak '.repeat(20).trim()} - 2026-03-05.xlsx`,
  )
})

test('saves the file into the chosen folder and says what it was called', async () => {
  const file = await makeFile(await rowsWith({}, {}), 'csv', DATE)
  const folder = madeUpFolder({})

  expect(await saveToFolder(folder.handle, file)).toBe('All GLTA - Example Wood - 2026-03-05.csv')

  expect(folder.files).toEqual({ 'All GLTA - Example Wood - 2026-03-05.csv': file.bytes })
})

test('never overwrites a file, and adds a number instead', async () => {
  const file = await makeFile(await rowsWith({}, {}), 'xlsx', DATE)
  const earlier = Uint8Array.of(1)
  const folder = madeUpFolder(
    { 'All GLTA - Example Wood - 2026-03-05.xlsx': earlier },
    { folders: ['All GLTA - Example Wood - 2026-03-05 (1).xlsx'] },
  )

  expect(await saveToFolder(folder.handle, file)).toBe('All GLTA - Example Wood - 2026-03-05 (2).xlsx')
  expect(await saveToFolder(folder.handle, file)).toBe('All GLTA - Example Wood - 2026-03-05 (3).xlsx')

  expect(folder.files).toEqual({
    'All GLTA - Example Wood - 2026-03-05.xlsx': earlier,
    'All GLTA - Example Wood - 2026-03-05 (2).xlsx': file.bytes,
    'All GLTA - Example Wood - 2026-03-05 (3).xlsx': file.bytes,
  })
})

test('leaves nothing behind when the file cannot be written', async () => {
  const file = await makeFile(await rowsWith({}, {}), 'xlsx', DATE)
  const earlier = { 'All GLTA - Example Wood - 2026-03-05.xlsx': Uint8Array.of(1) }

  const full = madeUpFolder({ ...earlier }, { full: true })
  await expect(saveToFolder(full.handle, file)).rejects.toThrow('Disk full')
  expect(full.files).toEqual(earlier)
})

test('asks again for permission to save, which the browser may have withdrawn', async () => {
  const file = await makeFile(await rowsWith({}, {}), 'xlsx', DATE)
  const lapsed = madeUpFolder({}, { permission: 'prompt', permissionWhenAsked: 'granted' })
  const blocked = madeUpFolder({}, { permission: 'prompt', permissionWhenAsked: 'denied' })

  await saveToFolder(lapsed.handle, file)
  expect(Object.keys(lapsed.files)).toEqual(['All GLTA - Example Wood - 2026-03-05.xlsx'])

  await expect(saveToFolder(blocked.handle, file)).rejects.toThrow()
  expect(blocked.files).toEqual({})
})

test('cuts text that is too long for a cell in Excel, and says so in the cell, but not in a CSV', async () => {
  const note = 'Ivy. '.repeat(8000)
  const longestThatFits = 'x'.repeat(32_767)
  const rows = (await rowsWith({}, {})).map((row) => ({
    ...row,
    'GLTA Notes': note,
    'GLTA Evidence': longestThatFits,
  }))

  const excel = await makeFile(rows, 'xlsx', DATE)
  const csv = await makeFile(rows, 'csv', DATE)

  const [sheet] = await readExcelFile(excel.bytes, { trim: false })
  const [headings = [], cells = []] = sheet?.data ?? []
  const saved = String(cells[headings.indexOf('GLTA Notes')])
  expect(saved).toHaveLength(32_767)
  expect(saved).toMatch(/^Ivy\. .* \[Cut short: too long for a cell in Excel\]$/)
  expect(cells[headings.indexOf('GLTA Evidence')]).toBe(longestThatFits)
  const { data } = Papa.parse<Record<string, string>>(text(csv.bytes).slice(1), { header: true })
  expect(data[0]?.['GLTA Notes']).toBe(note)
})
