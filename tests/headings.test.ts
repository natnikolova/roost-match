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
        'Feature PRF': 'PRF-I',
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

test('recognises the abbreviated headings of the GLTA field form', async () => {
  const result = await processRows(
    [
      {
        'OBJECTID *': 7,
        ProjectSite: 'Example Wood',
        Species: 'Oak',
        TreeDescription: 'Mature',
        DBH: 85,
        TreeSafetyComments: 'Dead limb',
        PRARoostPotential: 'PRF-M',
        'GlobalID *': 'tree-oak',
      },
    ],
    [
      {
        FeatRef: 'a',
        FeatDescription: 'Wound',
        FeatHeight: 4,
        FeatOrientation: 'South',
        GLTARoostSuitability: 'PRF-I',
        GLTAHibernation: 'No',
        GLTAFeatureLoc: 'Stem',
        GLTAPossible2Climb: 'Yes',
        GLTAEvidence: 'Staining',
        GLTALimitations: 'Ivy',
        GLTANotes: 'Extends upwards',
        GlobalIDLinkSite: 'tree-oak',
      },
    ],
  )

  expect(finished(result).columnsNotFound).toEqual([])
  expect(finished(result).rows).toMatchObject([
    {
      Project: 'Example Wood',
      'Tree Species': 'Oak',
      'Tree Description': 'Mature',
      DBH_cm: 85,
      Tree_safety_comment: 'Dead limb',
      'Feature Reference': 'a',
      'Feature Description': 'Wound',
      'Feature Height': 4,
      'Feature Orientation': 'South',
      'Feature PRF': 'PRF-I',
      'GLTA Hibernation': 'No',
      'GLTA Feature Location': 'Stem',
      'GLTA Possible to Climb': 'Yes',
      'GLTA Evidence': 'Staining',
      'GLTA Limitations': 'Ivy',
      'GLTA Notes': 'Extends upwards',
      'Missing information': 'Rating typed on the tree differs: "PRF-M"',
    },
  ])
})

test("never reads the field form's Aerial columns, which belong to a different survey", async () => {
  const result = await processRows(
    [{ OBJECTID: 7, GlobalID: 'tree-oak', AerialRoostPotential: 'FAR' }],
    [{ GlobalIDLinkSite: 'tree-oak', FeatRef: 'a', AerialRoostSuitability: 'FAR', AerialEvidence: 'Droppings' }],
  )

  const { rows, columnsNotFound } = finished(result)
  expect(rows).toMatchObject([{ 'Indicative Tree PRF': null, 'Feature PRF': null, 'GLTA Evidence': null }])
  expect(rows[0]?.['Missing information']).not.toContain('FAR')
  expect(columnsNotFound).toEqual(expect.arrayContaining(['Feature PRF', 'GLTA Evidence']))
})
