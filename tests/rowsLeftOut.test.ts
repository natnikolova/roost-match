import { expect, test } from 'vitest'
import { processSurvey } from '../src/processSurvey.ts'
import { csvOf } from './madeUpFiles.ts'
import { finished } from './survey.ts'

const TREES = 'OBJECTID,GlobalID,Tree Species,Easting,Northing\r\n7,tree-oak,Oak,400000,300000\r\n'
const PRFS = 'GlobalIDLinkSite,Feature Reference\r\ntree-oak,a\r\n'

const process = (trees: string, prfs = PRFS) =>
  processSurvey({ trees: csvOf('trees.csv', trees), prfs: csvOf('prfs.csv', prfs) })

test('skips rows that hold only spaces', async () => {
  const result = await process(`${TREES} ,, \u00a0,,\r\n`, `${PRFS}  ,\r\n`)

  expect(finished(result).totals).toMatchObject({ trees: 1, prfs: 1, unmatchedPrfs: 0 })
  expect(finished(result).notices.join()).not.toContain('left out')
})

test('leaves out rows with neither a GlobalID nor coordinates, and says which', async () => {
  const result = await process(`${TREES}Total: 1 tree,,,,\r\nNot surveyed: ash by the gate,,<Null>,,\r\n`)

  expect(finished(result).rows).toHaveLength(1)
  expect(finished(result).totals.trees).toBe(1)
  expect(finished(result).notices).toContain(
    'Rows 3 and 4 of trees.csv have no GlobalID and no coordinates, so they are left out and not counted as trees.',
  )
})

test('keeps a tree with only a GlobalID or only coordinates', async () => {
  const result = await process(`${TREES}8,tree-ash,Ash,,\r\n9,,Elm,400000,\r\n10,,Yew,400010,300000\r\n`)

  expect(finished(result).totals.trees).toBe(4)
  expect(finished(result).notices.join()).not.toContain('left out')
})
