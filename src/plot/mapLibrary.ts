import { Map, setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

// On its own so that it is only downloaded once there are trees to show on a map.
setWorkerUrl(workerUrl)

export { Map }
