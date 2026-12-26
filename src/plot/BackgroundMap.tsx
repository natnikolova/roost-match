import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react'
import type { Map } from 'maplibre-gl'
import type { MapPlane } from './mapPlane.ts'
import type { View } from './view.ts'

/**
 * Free, with no key, cookies or tracking. It is asked for squares of map, so it could tell roughly
 * which area is being looked at, but is never sent a tree. See docs/adr/0004.
 */
const STYLE = 'https://tiles.openfreemap.org/styles/bright'
const CLOSEST_ZOOM = 24

interface Props {
  plane: MapPlane
  view: View
  onReady: () => void
  /** There is no connection, or the browser can't draw maps. */
  onFail: () => void
}

/** The map under the trees. It only follows the plot, which does all the zooming and moving. */
export function BackgroundMap({ plane, view, onReady, onFail }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const camera = useEffectEvent(() => plane.cameraFor(view))
  const ready = useEffectEvent(onReady)
  const fail = useEffectEvent(onFail)

  useEffect(() => {
    let wanted = true
    const start = async () => {
      const library = await import('./mapLibrary.ts')
      if (!wanted || !holder.current) return
      const started = new library.Map({
        container: holder.current,
        style: STYLE,
        interactive: false,
        attributionControl: false,
        maxZoom: CLOSEST_ZOOM,
        fadeDuration: 0,
        ...camera(),
      })
      map.current = started
      // Shops, bus stops and the like would only get in the way of the trees.
      started.once('style.load', () => {
        for (const { id } of started.getStyle().layers) if (id.startsWith('poi_')) started.removeLayer(id)
      })
      let drawn = false
      started.once('load', () => {
        drawn = true
        ready()
      })
      // Once it has been drawn, a missing square is no reason to take the whole map away.
      started.on('error', () => {
        if (!drawn && wanted) fail()
      })
    }
    start().catch(() => {
      if (wanted) fail()
    })
    return () => {
      wanted = false
      map.current?.remove()
      map.current = null
    }
  }, [])

  useLayoutEffect(() => {
    map.current?.jumpTo(plane.cameraFor(view))
  }, [plane, view])

  return <div ref={holder} aria-hidden="true" className="h-full w-full" />
}
