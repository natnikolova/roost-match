import { expect, test } from 'vitest'
import { madeUpCsvFile } from '../samples/files.ts'
import { processSurvey } from '../src/processSurvey.ts'
import { finished, processRows } from './survey.ts'

/** A tree and a PRF with nothing missing, so that any flag comes from the value in doubt. */
const TREE = { OBJECTID: 7, GlobalID: 'tree-oak', 'Tree Species': 'Oak', DBH_cm: 85 }
const PRF = {
  GlobalIDLinkSite: 'tree-oak',
  'Feature Reference': 'a',
  'Feature Description': 'Knot-hole',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
}

test('flags a height or DBH that Excel stored as a date', async () => {
  const result = await processRows(
    [{ ...TREE, DBH_cm: new Date('2026-05-04T00:00:00Z') }],
    [{ ...PRF, 'Feature Height': new Date('2026-03-02T00:00:00Z') }],
  )

  expect(finished(result).rows).toMatchObject([
    {
      DBH_cm: '2026-05-04',
      'Feature Height': '2026-03-02',
      'Missing information':
        'DBH is a date (2026-05-04): Excel probably changed a range such as 2-3 into a date; Feature height is a date (2026-03-02): Excel probably changed a range such as 2-3 into a date',
    },
  ])
})

test.each(['02-Mar', 'Mar-26', '02/03/2026', '2-Mar-26'])('flags a height of %s in a CSV', async (height) => {
  const result = await processSurvey({
    trees: madeUpCsvFile('trees.csv', [{ ...TREE, Easting: 400000, Northing: 300000 }]),
    prfs: madeUpCsvFile('prfs.csv', [{ ...PRF, 'Feature Height': height }]),
  })

  expect(finished(result).rows[0]?.['Missing information']).toContain(`Feature height is a date (${height})`)
})

test.each(['2-3', '2–3 m', '2.5', '3/4', '10', 'about 3', '2-3-4 m'])('does not take a height of %s for a date', async (height) => {
  const result = await processRows([TREE], [{ ...PRF, 'Feature Height': height }])

  expect(finished(result).rows[0]?.['Missing information']).toBeNull()
})

test.each([0, '0', '0.0'])('flags a DBH of %j, but not a height of 0, which is at ground level', async (zero) => {
  const result = await processRows([{ ...TREE, DBH_cm: zero }], [{ ...PRF, 'Feature Height': zero }])

  expect(finished(result).rows[0]?.['Missing information']).toBe('DBH is 0')
})

test.each([-5, '-5', '-0.5'])('flags a DBH or a height of %j, because neither can be below 0', async (negative) => {
  const result = await processRows([{ ...TREE, DBH_cm: negative }], [{ ...PRF, 'Feature Height': negative }])

  expect(finished(result).rows).toMatchObject([
    {
      DBH_cm: negative,
      'Feature Height': negative,
      'Missing information': `DBH is below 0: ${negative}; Feature height is below 0: ${negative}`,
    },
  ])
})
