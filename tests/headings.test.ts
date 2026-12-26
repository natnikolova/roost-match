import { expect, test } from 'vitest'
import { finished, processRows } from './survey.ts'

test('recognises headings regardless of case, spaces, punctuation and the trailing * GIS adds', async () => {
  const result = await processRows(
    [{ 'Object ID': 7, 'global_id *': 'tree-oak', ' TREE-SPECIES *': 'Oak' }],
    [{ 'Global ID (Link Site)': 'tree-oak', featurereference: 'a', 'FEATURE_DESCRIPTION *': 'Wound' }],
  )

  expect(finished(result).rows).toMatchObject([
    { OBJECTID: 7, 'Tree Species': 'Oak', 'Feature Reference': 'a', 'Feature Description': 'Wound' },
  ])
})

test('names the columns it could not find, which are left blank', async () => {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: 'tree-oak', Project: 'Example Wood', Species: 'Oak', 'Trunk size': 85, 'Tree Description': 'Mature', Tree_safety_comment: null }],
    [
      {
        GlobalIDLinkSite: 'tree-oak',
        FeatRef: 'a',
        'Feature Description': 'Wound',
        Height: 4,
        'Which way': 'S',
        Hibernation: 'No',
        'Feature Location': 'Stem',
        'Possible to Climb': 'Yes',
        Evidence: null,
        Limitations: null,
        Notes: null,
      },
    ],
  )

  expect(finished(result).columnsNotFound).toEqual(['DBH_cm', 'Feature Orientation'])
})
