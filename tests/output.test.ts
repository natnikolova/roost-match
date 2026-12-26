import { strFromU8, unzipSync } from 'fflate'
import readExcelFile from 'read-excel-file/universal-single-thread'
import { expect, test } from 'vitest'
import { toExcel } from '../src/output/toExcel.ts'
import { finished, processRows } from './survey.ts'

const TREE = {
  OBJECTID: 7,
  GlobalID: 'tree-oak',
  Project: 'Example Wood',
  'Tree Species': 'Oak',
  Easting: 325183,
  Northing: 673539.5,
  'Tree Description': 'Mature oak, <ivy> & deadwood',
  DBH_cm: 85.5,
  Tree_safety_comment: '<Null>',
}

const PRF = {
  GlobalIDLinkSite: 'tree-oak',
  'Feature Reference': 'a',
  'Feature Description': 'Knot-hole',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
  'GLTA Hibernation': 'No',
  'GLTA Feature Location': 'Stem',
  'GLTA Possible to Climb': 'Yes',
  'GLTA Evidence': '<Null>',
  'GLTA Limitations': '=1+1',
  'GLTA Notes': ' Café side, 2–3 m ',
}

test('fills every column in the spec, in order, leaving later work blank and <Null> as exported', async () => {
  const [row] = finished(await processRows([TREE], [PRF])).rows

  expect(Object.entries(row ?? {})).toEqual([
    ['Project', 'Example Wood'],
    ['Tree ID', 'TBC'],
    ['Proposed Tree ID', 'T01'],
    ['OBJECTID', 7],
    ['Tree Species', 'Oak'],
    ['Tree Description', 'Mature oak, <ivy> & deadwood'],
    ['DBH_cm', 85.5],
    ['Tree_safety_comment', '<Null>'],
    ['Indicative Tree PRF', 'PRF-I'],
    ['Feature Reference', 'a'],
    ['Feature Description', 'Knot-hole'],
    ['Feature Height', 4],
    ['Feature Orientation', 'S'],
    ['Feature PRF', 'PRF-I'],
    ['GLTA Hibernation', 'No'],
    ['GLTA Feature Location', 'Stem'],
    ['GLTA Possible to Climb', 'Yes'],
    ['GLTA Evidence', '<Null>'],
    ['GLTA Limitations', '=1+1'],
    ['GLTA Notes', ' Café side, 2–3 m '],
    ['X', 325183],
    ['Y', 673539.5],
    ['OSGR', 'NT2518373539'],
    ['Missing information', null],
  ])
})

test('saves the finished rows as an Excel sheet of plain values', async () => {
  const { rows } = finished(await processRows([TREE], [PRF]))

  const bytes = await toExcel(rows)

  expect(await readExcelFile(bytes, { trim: false })).toEqual([
    {
      sheet: 'All GLTA',
      data: [Object.keys(rows[0] ?? {}), Object.values(rows[0] ?? {})],
    },
  ])
  const sheetXml = strFromU8(unzipSync(bytes)['xl/worksheets/sheet1.xml'] ?? new Uint8Array())
  expect(sheetXml).toContain('<sheetData>')
  expect(sheetXml).not.toMatch(/<f[ >]/)
})
