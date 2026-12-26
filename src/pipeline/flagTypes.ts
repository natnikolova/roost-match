/** Every type of flag, with what it means in a line, as it is explained on screen. */
export const FLAG_TYPES = {
  'GlobalID missing': 'No PRF can be matched to a tree without a GlobalID, so check the tree file.',
  'Possible duplicate PRF': 'These PRFs have the same GlobalID as another PRF, so one may be a copy. All of them are kept.',
  'No linked PRF': "No PRF in the PRF file belongs to these trees, so their row uses the tree's own rating and description.",

  'Rating typed on the tree differs':
    "The rating in the tree file isn't the highest one among the tree's PRFs. The saved file uses the highest PRF rating.",
  'Indicative Tree PRF may be too low':
    "One of the tree's PRFs has no rating, or one that isn't recognised, and it could be higher than the rest.",
  'No recognised Feature PRF to rate the tree by':
    "None of the tree's PRFs has a rating that is recognised, so its Indicative Tree PRF is blank.",
  'Feature PRF not recognised': "The rating isn't FAR, PRF, PRF-M, PRF-I or NONE. It is kept as typed.",
  'Feature PRF missing': "The PRF's rating is blank.",

  'Feature Reference changed':
    'The letter was blank or used twice on the same tree, so the PRFs were given new letters.',
  'Letters not given in date order':
    "New letters normally follow the dates the PRFs were recorded, but a date is missing or can't be read.",

  'Missing coordinates': "The tree's position is blank or 0, 0, so it isn't on the map or numbered.",
  "Coordinates can't be read": "The tree's position isn't written as numbers.",
  'Tree outside of GB': "The position isn't in Great Britain, so the tree isn't on the map or numbered.",
  'The two positions differ':
    'The tree file gives two positions for the tree, more than 100 m apart. Check which is right.',
  'Possible recording fault: more than 50 km from the middle of the project':
    'The tree is a long way from the others, so its position may be wrong. It is still numbered.',

  'Tree species missing': 'The species is blank in the tree file.',
  'DBH missing': 'The trunk diameter is blank in the tree file.',
  'DBH is 0': 'The trunk diameter is 0, which is probably a blank or a mistake.',
  'DBH is below 0': "A trunk diameter can't be a negative number, so check what was typed.",
  'DBH is a date': 'Excel probably turned a range such as 2-3 into a date.',
  'Feature description missing': 'The type of feature is blank in the PRF file.',
  'Feature height missing': 'The height of the feature is blank in the PRF file.',
  'Feature height is below 0': "A height can't be a negative number, so check what was typed.",
  'Feature height is a date': 'Excel probably turned a range such as 2-3 into a date.',
  'Feature orientation missing': 'The direction the feature faces is blank in the PRF file.',
  'Excel error in a cell': 'A cell holds an error such as #N/A instead of a value. It is kept as it is.',
} as const

export type FlagType = keyof typeof FLAG_TYPES
