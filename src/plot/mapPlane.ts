import proj4 from 'proj4'
import type { Position } from '../pipeline/gridReference.ts'
import type { View } from './view.ts'

/** British National Grid. This way of converting it is good to about 5 metres. */
const NATIONAL_GRID =
  '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy ' +
  '+towgs84=446.448,-125.157,542.06,0.1502,0.247,0.8421,-20.4894 +units=m +no_defs'
const toLongitudeLatitude = proj4(NATIONAL_GRID, 'WGS84')

/** What web maps take the earth's radius to be, in metres. */
const EARTH_RADIUS = 6378137
/** The width in pixels of the whole world on a MapLibre map at zoom 0. */
const WORLD_AT_ZOOM_0 = 512

/**
 * The flat surface that web maps are drawn on, shrunk so that a metre is a metre where the trees are.
 * Placed on it, trees line up with the map at any scale without the map having to be turned.
 */
export interface MapPlane {
  place: (position: Position) => Position
  /** What to ask the map for, so that it shows the same ground as this view. */
  cameraFor: (view: View) => { center: [number, number]; zoom: number }
}

export function mapPlaneFor(positions: Position[]): MapPlane {
  const latitudes = positions.map((position) => locate(position)[1]).sort((a, b) => a - b)
  const middle = latitudes[Math.floor(latitudes.length / 2)] ?? 54
  const shrink = Math.cos(radians(middle))
  return {
    place(position) {
      const [longitude, latitude] = locate(position)
      return {
        easting: EARTH_RADIUS * radians(longitude) * shrink,
        northing: EARTH_RADIUS * Math.asinh(Math.tan(radians(latitude))) * shrink,
      }
    },
    cameraFor({ centre, metresPerPixel }) {
      const across = centre.easting / shrink / EARTH_RADIUS
      const up = centre.northing / shrink / EARTH_RADIUS
      return {
        center: [degrees(across), degrees(Math.atan(Math.sinh(up)))],
        zoom: Math.log2((2 * Math.PI * EARTH_RADIUS * shrink) / (WORLD_AT_ZOOM_0 * metresPerPixel)),
      }
    },
  }
}

function locate({ easting, northing }: Position): [number, number] {
  const [longitude = 0, latitude = 0] = toLongitudeLatitude.forward([easting, northing])
  return [longitude, latitude]
}

const radians = (angle: number) => (angle * Math.PI) / 180
const degrees = (angle: number) => (angle * 180) / Math.PI
