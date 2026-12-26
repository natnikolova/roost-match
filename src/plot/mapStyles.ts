/**
 * Limited to this app's address and to background maps, because anyone can read it in the page. It
 * is put in when the app is built. Without one there is no satellite view to choose.
 */
const ESRI_KEY: string | undefined = import.meta.env.VITE_ESRI_KEY

export type MapStyle = 'map' | 'satellite'

export const HAS_SATELLITE = Boolean(ESRI_KEY)

/**
 * Neither service is ever sent a tree. They are asked for squares of map, so each could tell roughly
 * which area is being looked at, and Esri only once Satellite is chosen. See docs/adr/0004 and 0005.
 */
export const STYLE_URLS: Record<MapStyle, string> = {
  map: 'https://tiles.openfreemap.org/styles/bright',
  satellite: `https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery?token=${ESRI_KEY}`,
}

/** Any closer, and most of Britain has no pictures. These are enlarged instead. */
export const CLOSEST_PICTURES = 19
