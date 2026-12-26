import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react'
import type { Map } from 'maplibre-gl'
import type { MapPlane } from './mapPlane.ts'
import { CLOSEST_PICTURES, STYLE_URLS, type MapStyle } from './mapStyles.ts'
import type { View } from './view.ts'

const CLOSEST_ZOOM = 24

interface Props {
  /** To change it, give the component another key, so that it starts again. */
  mapStyle: MapStyle
  plane: MapPlane
  view: View
  onReady: () => void
  /** There is no connection, or the browser can't draw maps. */
  onFail: () => void
}

/** The map under the trees. It only follows the plot, which does all the zooming and moving. */
export function BackgroundMap({ mapStyle, plane, view, onReady, onFail }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const styleUrl = useEffectEvent(() => STYLE_URLS[mapStyle])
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
      started.setStyle(styleUrl(), {
        transformStyle: (_, next) => {
          for (const source of Object.values(next.sources)) {
            if (source.type === 'raster') source.maxzoom = Math.min(source.maxzoom ?? CLOSEST_PICTURES, CLOSEST_PICTURES)
          }
          return next
        },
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
