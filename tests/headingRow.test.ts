import { expect, test } from 'vitest'
import { processSurvey } from '../src/processSurvey.ts'
import { csvOf } from './madeUpFiles.ts'
import { finished, stopped } from './survey.ts'

const TREES = 'OBJECTID,GlobalID,Tree Species,Easting,Northing\r\n7,tree-oak,Oak,400000,300000\r\n'
const PRFS = 'GlobalIDLinkSite,Feature Reference,Feature Orientation\r\ntree-oak,a,N\r\n'

const process = (trees: string, prfs = PRFS) =>
  processSurvey({ trees: csvOf('trees.csv', trees), prfs: csvOf('prfs.csv', prfs) })

test('finds the headings below title rows, and says which row they are in', async () => {
  const title = 'Example Wood trees,,\r\n\r\nProject,Example Wood\r\n'
  const result = await process(title + TREES, `Example Wood PRFs\r\n${PRFS}`)

  expect(finished(result).rows).toMatchObject([{ 'Tree Species': 'Oak', 'Feature Orientation': 'N', X: 400000 }])
  expect(finished(result).totals).toMatchObject({ trees: 1, prfs: 1 })
  expect(finished(result).notices).toEqual(
    expect.arrayContaining([
      'The headings of trees.csv were found in row 4. The rows above it are left out.',
      'The headings of prfs.csv were found in row 2. The rows above it are left out.',
    ]),
  )
})

test('says nothing about headings in the first row that is filled in', async () => {
  const result = await process(`\r\n${TREES}`)

  expect(finished(result).totals.trees).toBe(1)
  expect(finished(result).notices.join()).not.toContain('headings')
})

test('still finds the headings below a title when a needed column goes by another name', async () => {
  const trees = `Example Wood trees\r\n${TREES.replace('GlobalID', 'Unique code')}`
  const result = await process(trees)

  expect(stopped(result)).toEqual([expect.stringContaining('Headings found: OBJECTID, Unique code, Tree')])
  expect(result.columnsToPick[0]?.columns[1]).toEqual({
    column: 1,
    name: 'Unique code',
    samples: ['tree-oak'],
  })
})

test('takes no row of data for headings when none of the headings are known', async () => {
  const result = await process('Code,Kind,Across,Up\r\nE,N,400000,300000\r\n')

  expect(stopped(result)[0]).toContain('Headings found: Code, Kind, Across, Up.')
})

test('uses the separator named in the first line, which Excel hides', async () => {
  const result = await process(`sep=;\r\n${TREES.replaceAll(',', ';')}`)

  expect(finished(result).rows).toMatchObject([{ OBJECTID: 7 }])
  expect(finished(result).notices.join()).not.toContain('headings')
})
