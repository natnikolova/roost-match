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

/**
 * Warm colours are undecided (FAR, PRF). Blues are decided, and darker for more bats. The four
 * were checked against each other for colour-blind readers, and each also has its own shape.
 */
const RATING_LOOKS: Record<Rating, MarkLook> = {
  'FAR': { name: 'FAR', fill: '#ec4647', edge: '#9f1d1f', path: 'M0-7.5 7 5H-7Z' },
  'PRF': { name: 'PRF (undecided)', fill: '#f2a600', edge: '#8a5a00', path: 'M0-7.5 7.5 0 0 7.5-7.5 0Z' },
  'PRF-M': { name: 'PRF-M', fill: '#1757ac', edge: '#0d356b', path: 'M-5.5-5.5H5.5V5.5H-5.5Z' },
  'PRF-I': { name: 'PRF-I', fill: '#6aabf1', edge: '#1b64be', path: 'M-6 0A6 6 0 0 1 6 0 6 6 0 0 1-6 0Z' },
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
