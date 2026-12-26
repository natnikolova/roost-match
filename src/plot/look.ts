import { RATINGS, type Rating } from '../pipeline/ratings.ts'

/** Every colour in the tree map, for a white panel or a pale map. */
export const PLOT_COLOURS = {
  panel: '#ffffff',
  label: '#0f172a',
  /** The ring round the tree whose card is showing. */
  ring: '#0f172a',
  scaleBar: '#334155',
}

export interface MarkLook {
  /** What the legend and the card call it. */
  name: string
  fill: string
  /** A darker outline, so that pale fills stand out from the panel. */
  edge: string
  /** The shape, centred on 0, 0 and about 12 pixels across. */
  path: string
}

const TRIANGLE = 'M0-7.5 7 5H-7Z'

/**
 * The three triangles are the ecologists' own choice of colours. They run from dark to pale, so that
 * they can also be told apart by readers who don't see red and orange as different. FAR ranks
 * highest, so it has a shape and a colour of its own.
 */
const RATING_LOOKS: Record<Rating, MarkLook> = {
  'FAR': { name: 'FAR', fill: '#7a2fd0', edge: '#3d1174', path: 'M0-7.5 7.5 0 0 7.5-7.5 0Z' },
  'PRF': { name: 'PRF (undecided)', fill: '#ffe11a', edge: '#6b5600', path: TRIANGLE },
  'PRF-M': { name: 'PRF-M', fill: '#cc1628', edge: '#650813', path: TRIANGLE },
  'PRF-I': { name: 'PRF-I', fill: '#f98412', edge: '#863c00', path: TRIANGLE },
  'NONE': {
    name: 'NONE',
    fill: '#64748b',
    edge: '#475569',
    path: 'M0-2.2 3.4-5.6 5.6-3.4 2.2 0 5.6 3.4 3.4 5.6 0 2.2-3.4 5.6-5.6 3.4-2.2 0-5.6-3.4-3.4-5.6Z',
  },
}

const NO_RATING: MarkLook = {
  name: 'No recognised rating',
  fill: '#ffffff',
  edge: '#475569',
  path: 'M-5 0A5 5 0 0 1 5 0 5 5 0 0 1-5 0Z',
}

export function lookOf(rating: Rating | null): MarkLook {
  return rating === null ? NO_RATING : RATING_LOOKS[rating]
}

/** Every rating a tree can have, highest first. */
export const LEGEND_RATINGS: (Rating | null)[] = [...RATINGS, null]
