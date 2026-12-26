import { madeUpExcelFile, type MadeUpFile, type MadeUpRow } from './files.ts'

/*
 * An entirely invented survey. Never replace any of it with real data.
 * Headings are written the way GIS exports them, some with a trailing " *".
 */

const SURVEYOR = 'surveyor@example.com'

const treeId = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`

const species = ['Oak', 'Ash', 'Beech', 'Sycamore', 'Scots pine', 'Alder', 'Field maple', 'Lime', 'Oak']

/** The rating typed on each tree. Tree 3's isn't the one its PRFs give. */
const ownRatings = ['PRF-M', 'FAR', 'PRF-M', 'PRF-M', '<Null>', '<Null>', 'PRF-I', 'PRF', 'PRF-I']

export const MADE_UP_TREES: MadeUpRow[] = species.map((name, index) => {
  const number = index + 1
  return {
    'OBJECTID *': 100 + number,
    GlobalID: `{${treeId(number).toUpperCase()}}`,
    // Links to something else, as in real exports. It must never be used for matching.
    GlobalIDLinkSite: treeId(number + 1),
    Project: 'Example Wood',
    'Tree ID': `T${String(number).padStart(2, '0')}`,
    'Tree Species': name,
    'Tree Description': number === 9 ? 'Knot-hole on the stem, not recorded separately' : `Invented ${name.toLowerCase()}, no. ${number}`,
    DBH_cm: number === 4 ? null : 30 + number * 7,
    Tree_safety_comment: number === 3 ? 'Dead limb over the path' : '<Null>',
    PRARoostPotential: ownRatings[index] ?? null,
    Easting: 400000 + number * 25,
    Northing: 300000 - number * 40,
    Creator: SURVEYOR,
  }
})

/** Which tree each PRF belongs to. Trees 50 and 51 aren't in the tree file; tree 9 has no PRF. */
const prfTrees = [1, 1, 1, 2, 3, 3, 4, 5, 5, 5, 5, 6, 7, 7, 8, 8, 50, 51]
const features = ['Knot-hole', 'Wound', 'Tear-out', 'Lifting bark', 'Hazard beam']
const orientations = ['N', 'SE', 'S', 'W']
const ratings = ['PRF-I', 'PRF-M', 'PRF-I', 'FAR', 'PRF']

/** Tree 5 has a repeated letter and a blank one. */
const letters = ['a', 'b', 'c', 'a', 'a', 'b', 'a', 'a', 'a', 'b', null, 'a', 'a', 'b', 'a', 'b', 'a', 'a']

export const MADE_UP_PRFS: MadeUpRow[] = prfTrees.map((tree, index) => {
  return {
    'OBJECTID *': 500 + index,
    GlobalIDLinkSite: treeId(tree),
    'Feature Reference *': letters[index] ?? null,
    'Feature Description': features[index % features.length] ?? null,
    'Feature Height': index === 6 ? '<Null>' : 2 + (index % 7),
    'Feature Orientation': orientations[index % orientations.length] ?? null,
    'Feature PRF': index === 13 ? 'Moderate' : (ratings[index % ratings.length] ?? null),
    'GLTA Hibernation': index % 3 === 0 ? 'Yes' : 'No',
    'GLTA Feature Location': index % 2 === 0 ? 'Stem' : 'Limb',
    'GLTA Possible to Climb': index % 4 === 0 ? 'No' : 'Yes',
    'GLTA Evidence': '<Null>',
    'GLTA Limitations': index === 2 ? 'Ivy, so only part of the feature was visible' : '<Null>',
    'GLTA Notes': index === 0 ? 'Café side of the path, 2–3 m from the fence' : '<Null>',
    'Date Recorded': new Date(Date.UTC(2026, 1, 3, 9, index * 7)),
    Creator: SURVEYOR,
  }
})

export async function madeUpSurveyFiles(): Promise<{ trees: MadeUpFile; prfs: MadeUpFile }> {
  return {
    trees: await madeUpExcelFile('sample-trees.xlsx', MADE_UP_TREES),
    prfs: await madeUpExcelFile('sample-prfs.xlsx', MADE_UP_PRFS),
  }
}
