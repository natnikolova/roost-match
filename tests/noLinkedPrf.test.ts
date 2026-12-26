import { expect, test } from 'vitest'
import { finished, processRows } from './survey.ts'

const TREE = {
  OBJECTID: 7,
  GlobalID: 'tree-oak',
  'Tree Species': 'Oak',
  DBH_cm: 85,
  'Tree Description': 'Knot-hole at 4 m on the south side',
  PRARoostPotential: 'PRF-M',
}
const OTHER_TREE = { ...TREE, OBJECTID: 8, GlobalID: 'tree-ash', PRARoostPotential: null }
/** A PRF of the other tree, so that the files do belong together. */
const OTHER_PRF = {
  GlobalIDLinkSite: 'tree-ash',
  'Feature Reference': 'a',
  'Feature Description': 'Wound',
  'Feature Height': 4,
  'Feature Orientation': 'S',
  'Feature PRF': 'PRF-I',
}

const NO_LINKED_PRF = "No linked PRF, so this row uses the tree's own rating and description"

test("gives a tree with no linked PRF one row, from the tree's own rating and description", async () => {
  const { rows, totals } = finished(await processRows([TREE, OTHER_TREE], [OTHER_PRF]))

  expect(rows.filter((row) => row['OBJECTID'] === 7)).toEqual([
    expect.objectContaining({
      'Tree Species': 'Oak',
      'Tree Description': 'Knot-hole at 4 m on the south side',
      'Indicative Tree PRF': 'PRF-M',
      'Feature Reference': 'a',
      'Feature Description': 'See GLTA Notes',
      'Feature Height': 'See GLTA Notes',
      'Feature Orientation': 'See GLTA Notes',
      'Feature PRF': 'PRF-M',
      'GLTA Hibernation': 'See GLTA Notes',
      'GLTA Feature Location': 'See GLTA Notes',
      'GLTA Possible to Climb': 'See GLTA Notes',
      'GLTA Evidence': 'See GLTA Notes',
      'GLTA Limitations': 'See GLTA Notes',
      'GLTA Notes': 'Knot-hole at 4 m on the south side',
      'Missing information': NO_LINKED_PRF,
    }),
  ])
  expect(rows).toHaveLength(2)
  expect(totals).toMatchObject({ prfs: 1, treesWithoutPrfs: 1 })
})

test.each([
  ['blank', null, `${NO_LINKED_PRF}; Feature PRF missing`],
  ['not recognised', 'Low', `${NO_LINKED_PRF}; Feature PRF not recognised: "Low"`],
])('flags only that and the rating when the own rating of such a tree is %s', async (_, ownRating, flags) => {
  const { rows } = finished(
    await processRows([{ ...TREE, PRARoostPotential: ownRating }, OTHER_TREE], [OTHER_PRF]),
  )

  expect(rows.find((row) => row['OBJECTID'] === 7)).toMatchObject({
    'Indicative Tree PRF': null,
    'Feature PRF': ownRating,
    'Missing information': flags,
  })
})

test('warns that the files may not belong together when no PRF matches any tree', async () => {
  const unrelated = await processRows([TREE], [OTHER_PRF])
  const related = await processRows([TREE, OTHER_TREE], [OTHER_PRF])

  const warning =
    'No PRF matches any tree, so every row uses the tree’s own details. Check that both files are from the same project and in the right boxes.'
  expect(finished(unrelated).notices).toContain(warning)
  expect(finished(related).notices).not.toContain(warning)
})
