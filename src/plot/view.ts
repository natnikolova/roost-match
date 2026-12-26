import type { Position } from '../pipeline/gridReference.ts'

/** Which part of the ground the plot shows. One scale for both directions, with north up. */
export interface View {
  centre: Position
  metresPerPixel: number
}

export interface Size {
  width: number
  height: number
}

/** A place on the plot, in pixels from its top left corner. */
export interface Point {
  x: number
  y: number
}

/** Room round the edge for the outermost marks and their labels. */
const MARGIN = 44
/** Close enough to tell apart trees a few centimetres from each other. */
const CLOSEST = 0.01
/** As close as fitting trees into view goes, so that a single tree isn't shown at an odd scale. */
const CLOSEST_FIT = 0.1

export function toPoint({ easting, northing }: Position, { centre, metresPerPixel }: View, size: Size): Point {
  return {
    x: size.width / 2 + (easting - centre.easting) / metresPerPixel,
    y: size.height / 2 - (northing - centre.northing) / metresPerPixel,
  }
}

/** The closest view that has every position in it. */
export function fitView(positions: Position[], size: Size): View {
  const { west, east, south, north } = boundsOf(positions)
  return {
    centre: { easting: (west + east) / 2, northing: (south + north) / 2 },
    metresPerPixel: Math.max(
      (east - west) / Math.max(size.width - 2 * MARGIN, 1),
      (north - south) / Math.max(size.height - 2 * MARGIN, 1),
      CLOSEST_FIT,
    ),
  }
}

/** Zooms so that the ground under `about` stays where it is. A factor above 1 zooms in. */
export function zoomView(view: View, factor: number, about: Point, size: Size, positions: Position[]): View {
  const furthest = fitView(positions, size).metresPerPixel * 1.5
  const metresPerPixel = Math.min(Math.max(view.metresPerPixel / factor, CLOSEST), furthest)
  const change = view.metresPerPixel - metresPerPixel
  const centre = {
    easting: view.centre.easting + (about.x - size.width / 2) * change,
    northing: view.centre.northing - (about.y - size.height / 2) * change,
  }
  return keepNear(positions, { centre, metresPerPixel })
}

/** Moves the ground by this many pixels, as if dragged. */
export function moveView({ centre, metresPerPixel }: View, x: number, y: number, positions: Position[]): View {
  return keepNear(positions, {
    centre: {
      easting: centre.easting - x * metresPerPixel,
      northing: centre.northing + y * metresPerPixel,
    },
    metresPerPixel,
  })
}

export function isInView({ x, y }: Point, { width, height }: Size, margin = 0): boolean {
  return x >= margin && x <= width - margin && y >= margin && y <= height - margin
}

/** Stops the trees from being lost by moving too far off the edge of them. */
function keepNear(positions: Position[], { centre, metresPerPixel }: View): View {
  const { west, east, south, north } = boundsOf(positions)
  return {
    centre: {
      easting: Math.min(Math.max(centre.easting, west), east),
      northing: Math.min(Math.max(centre.northing, south), north),
    },
    metresPerPixel,
  }
}

function boundsOf(positions: Position[]) {
  const eastings = positions.map(({ easting }) => easting)
  const northings = positions.map(({ northing }) => northing)
  return {
    west: Math.min(...eastings),
    east: Math.max(...eastings),
    south: Math.min(...northings),
    north: Math.max(...northings),
  }
}
