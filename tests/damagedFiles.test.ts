import { expect, test } from 'vitest'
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
