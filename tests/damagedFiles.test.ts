import { expect, test } from 'vitest'
import { madeUpExcelFile } from '../samples/files.ts'
import { csvOf } from './madeUpFiles.ts'
import { processSurvey } from '../src/processSurvey.ts'
import { finished, stopped } from './survey.ts'

const TREES = 'OBJECTID,GlobalID,Easting,Northing\r\n7,tree-oak,400000,300000\r\n'
const PRFS =
  'GlobalIDLinkSite,Feature Reference,Feature Description,GLTA Notes\r\n' +
  'tree-oak,a,Knot-hole,Café side\r\ntree-oak,b,Wound,Ivy\r\n'

/** Bytes that aren't UTF-8, one for each character. */
const oneByteEach = (text: string) => Uint8Array.from(text, (character) => character.charCodeAt(0))

function utf16(text: string, order: 'little' | 'big', mark = true): Uint8Array {
  const bytes = [...(mark ? '\uFEFF' : ''), ...text].flatMap((character) => {
    const code = character.charCodeAt(0)
    return order === 'little' ? [code & 255, code >> 8] : [code >> 8, code & 255]
  })
  return Uint8Array.from(bytes)
}

test.each([
  ['little-endian', utf16(PRFS, 'little')],
  ['big-endian', utf16(PRFS, 'big')],
  ['little-endian with no byte order mark', utf16(PRFS, 'little', false)],
])('reads a CSV saved as UTF-16, %s', async (_, bytes) => {
  const result = await processSurvey({ trees: csvOf('trees.csv', TREES), prfs: { name: 'prfs.csv', bytes } })

  expect(finished(result).rows).toMatchObject([
    { 'Feature Description': 'Knot-hole', 'GLTA Notes': 'Café side' },
    { 'Feature Description': 'Wound', 'GLTA Notes': 'Ivy' },
  ])
})

test('keeps the accents of a UTF-8 file that has a few bytes from Windows-1252 in it', async () => {
  const [before, after] = PRFS.split('Ivy')
  const bytes = Uint8Array.from([
    ...csvOf('', `${before}Ivy on a v`).bytes,
    ...oneByteEach('\xe9t\xe9ran'),
    ...csvOf('', after ?? '').bytes,
  ])
  const result = await processSurvey({ trees: csvOf('trees.csv', TREES), prfs: { name: 'prfs.csv', bytes } })

  expect(finished(result).rows).toMatchObject([
    { 'GLTA Notes': 'Café side' },
    { 'GLTA Notes': 'Ivy on a vétéran' },
  ])
})

const NAMED_ROW = 'Correct it, or export the file again.'

test.each([
  ['the last', 'tree-oak,b,"Wound,Ivy\r\ntree-oak,c,Tear-out,Moss\r\n', 3],
  ['an earlier', '"tree-oak,b,Wound,Ivy\r\ntree-oak,c,"Tear-out",Moss\r\ntree-oak,d,Wound,Moss\r\n', 3],
])('stops at a quotation mark that is never closed, on %s row', async (_, rows, row) => {
  const prfs = csvOf('prfs.csv', PRFS.replace('tree-oak,b,Wound,Ivy\r\n', rows))
  const result = await processSurvey({ trees: csvOf('trees.csv', TREES), prfs })

  expect(stopped(result)).toEqual([
    `prfs.csv is damaged at row ${row}: a quotation mark (") isn't closed or is out of place, so it's unclear where the next column starts. ${NAMED_ROW}`,
  ])
})

test('stops at a row with more filled cells than there are headings', async () => {
  const trees = 'OBJECTID,GlobalID,Tree Species,Easting,Northing\r\n7,tree-oak,Oak, old,400000,300000\r\n8,tree-ash,Ash,400000,300000,,\r\n'
  const result = await processSurvey({ trees: csvOf('trees.csv', trees), prfs: csvOf('prfs.csv', PRFS) })

  expect(stopped(result)).toEqual([
    "trees.csv is damaged: row 2 has more cells than there are headings, usually because a value has a comma in it and isn't in quotation marks. Correct it, or export the file again. If the extra cells belong there, give their column a heading.",
  ])
})

test('reads an Excel file that was renamed to .csv', async () => {
  const { bytes } = await madeUpExcelFile('', [{ GlobalIDLinkSite: 'tree-oak', 'Feature Reference': 'a', 'GLTA Notes': 'Ivy' }])
  const result = await processSurvey({ trees: csvOf('trees.csv', TREES), prfs: { name: 'prfs.csv', bytes } })

  expect(finished(result).rows).toMatchObject([{ 'Feature Reference': 'a', 'GLTA Notes': 'Ivy' }])
})
