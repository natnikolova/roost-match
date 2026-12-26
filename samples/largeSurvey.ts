import type { MadeUpRow } from './files.ts'

/*
 * A larger invented survey, shaped like a typical project: two groups of trees a few kilometres
 * apart, most of them 5 to 20 metres from the next. Never replace any of it with real data.
 */

const SURVEYOR = 'surveyor@example.com'
const TREES_PER_GROUP = [92, 64]
const GROUPS = [
  { Easting: 400300, Northing: 302200 },
  { Easting: 402100, Northing: 300100 },
]
const SPECIES = ['Oak', 'Ash', 'Beech', 'Sycamore', 'Scots pine', 'Alder', 'Field maple', 'Lime']
const RATINGS = ['PRF-I', 'PRF-I', 'PRF-I', 'PRF-M', 'PRF-M', 'NONE', 'NONE', 'PRF', 'FAR', 'Moderate']

/** Gives the same numbers from 0 to 1 every time, so that the files never change. */
function madeUpNumbers(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

const random = madeUpNumbers(20260)
const pick = <Item>(items: Item[]) => items[Math.floor(random() * items.length)] as Item

interface Place {
  Easting: number
  Northing: number
}

/** Walks from tree to tree, 5 to 20 metres at a time, wandering but staying near the start. */
function madeUpGroup(start: Place, size: number): Place[] {
  const places = [start]
  let heading = random() * 2 * Math.PI
  while (places.length < size) {
    const from = pick(places.slice(-4))
    heading += (random() - 0.5) * 1.6
    const metres = 5 + random() * 15
    const next = {
      Easting: Math.round((from.Easting + Math.cos(heading) * metres) * 10) / 10,
      Northing: Math.round((from.Northing + Math.sin(heading) * metres) * 10) / 10,
    }
    const nearest = Math.min(...places.map((place) => metresBetween(place, next)))
    if (nearest >= 5 && metresBetween(start, next) < 220) places.push(next)
    else heading += 2
  }
  return places
}

function metresBetween(one: Place, other: Place): number {
  return Math.hypot(one.Easting - other.Easting, one.Northing - other.Northing)
}

const NOT_RECORDED = { Easting: null, Northing: null }

const places: { Easting: number | null; Northing: number | null }[] = [
  ...GROUPS.flatMap((start, index) => madeUpGroup(start, TREES_PER_GROUP[index] ?? 0)),
  // On its own between the two groups.
  { Easting: 401350, Northing: 301020 },
  // Two trees recorded at the same place.
  { Easting: 401600, Northing: 300700 },
  { Easting: 401600, Northing: 300700 },
  // Faults: about 60 km north of the rest, not recorded, and outside the National Grid area.
  { Easting: 400300, Northing: 362200 },
  NOT_RECORDED,
  NOT_RECORDED,
  { Easting: 4003000, Northing: 302200 },
]

const treeId = (number: number) => `00000000-0000-4000-9000-${String(number).padStart(12, '0')}`

export const LARGE_MADE_UP_TREES: MadeUpRow[] = places.map((place, index) => {
  const species = pick(SPECIES)
  return {
    'OBJECTID *': 1000 + index,
    GlobalID: treeId(index),
    Project: 'Example Valley',
    'Tree ID': `T${index + 1}`,
    'Tree Species': index === 20 ? '<Null>' : species,
    'Tree Description': `Invented ${species.toLowerCase()}`,
    DBH_cm: 25 + Math.floor(random() * 90),
    PRARoostPotential: '<Null>',
    ...place,
    Creator: SURVEYOR,
  }
})

export const LARGE_MADE_UP_PRFS: MadeUpRow[] = places.flatMap((_, tree) =>
  Array.from({ length: 1 + Math.floor(random() ** 2 * 4) }, (_, feature) => ({
    GlobalIDLinkSite: treeId(tree),
    'Feature Reference': 'abcd'[feature] ?? null,
    'Feature Description': pick(['Knot-hole', 'Wound', 'Tear-out', 'Lifting bark']),
    'Feature Height': 1 + Math.floor(random() * 12),
    'Feature Orientation': pick(['N', 'E', 'S', 'W']),
    'Feature PRF': pick(RATINGS),
    Creator: SURVEYOR,
  })),
)
