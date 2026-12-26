import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { BackgroundMap } from './BackgroundMap.tsx'
import { LEGEND_RATINGS, PLOT_COLOURS } from './look.ts'
import { LABEL_SIZE, placeLabels } from './labels.ts'
import { mapPlaneFor } from './mapPlane.ts'
import { HAS_SATELLITE, type MapStyle } from './mapStyles.ts'
import { RatingMark } from './RatingMark.tsx'
import { ScaleBar } from './ScaleBar.tsx'
import { describeTree, TreeCard } from './TreeCard.tsx'
import type { PlacedTree } from './TreePlot.tsx'
import { useMapChoice } from './useMapChoice.ts'
import { fitView, isInView, moveView, toPoint, zoomView, type Point, type Size, type View } from './view.ts'

/** How near the pointer has to be to a tree to show its card, in pixels. */
const REACH = 24
/** How far the pointer can wander before a click counts as a drag. */
const CLICK_WANDER = 4
const ZOOM_STEP = 1.6
const MOVE_STEP = 80

/** The plot itself, with zooming and moving. `trees` are in the order the arrow keys go through. */
export function PlotArea({ trees }: { trees: PlacedTree[] }) {
  const plot = useRef<SVGSVGElement>(null)
  const marks = useRef(new Map<PlacedTree, SVGGElement>())
  const drag = useRef<{ from: Point; last: Point; moved: boolean } | null>(null)

  const size = useSize(plot)
  const [chosenView, setChosenView] = useState<View | 'main group' | 'all trees'>('main group')
  const [hovered, setHovered] = useState<PlacedTree | null>(null)
  const [focused, setFocused] = useState<PlacedTree | null>(null)
  const [lastFocused, setLastFocused] = useState<PlacedTree | null>(null)

  const [mapWanted, setMapWanted] = useMapChoice()
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [mapStyle, setMapStyle] = useState<MapStyle>('map')
  // Back to the map for other trees, so that Esri is only asked about places it was chosen for.
  const [treesBefore, setTreesBefore] = useState(trees)
  if (trees !== treesBefore) {
    setTreesBefore(trees)
    if (mapStyle === 'satellite') {
      setMapStyle('map')
      setMapState('loading')
    }
  }
  const mapShown = mapWanted && mapState === 'ready'
  const plane = useMemo(() => mapPlaneFor(trees.map(({ position }) => position)), [trees])
  /** Where each tree goes on the map. */
  const places = useMemo(() => new Map(trees.map((tree) => [tree, plane.place(tree.position)])), [trees, plane])
  const placeOf = (tree: PlacedTree) => places.get(tree) ?? tree.position
  const positions = useMemo(() => [...places.values()], [places])
  const mainGroup = useMemo(() => {
    const near = trees.filter(({ farAway }) => !farAway)
    return near.length > 0 ? near : trees
  }, [trees])
  const view = useMemo(() => {
    if (chosenView === 'all trees') return fitView(positions, size)
    if (chosenView === 'main group') return fitView(mainGroup.flatMap((tree) => places.get(tree) ?? []), size)
    return chosenView
  }, [chosenView, positions, places, mainGroup, size])

  const { metresPerPixel } = view
  // Placed for the whole project at this scale, so that labels stay put while the plot is moved.
  const labels = useMemo(() => {
    const spots = placeLabels(
      trees.map((tree, index) => ({
        x: (positions[index]?.easting ?? 0) / metresPerPixel,
        y: -(positions[index]?.northing ?? 0) / metresPerPixel,
        text: tree.proposedTreeId,
      })),
    )
    return new Map(trees.map((tree, index) => [tree, spots[index] ?? null]))
  }, [trees, positions, metresPerPixel])

  /** For each tree, the Proposed Tree IDs of others recorded at exactly the same position. */
  const samePlace = useMemo(() => {
    const spots = Map.groupBy(trees, ({ position }) => `${position.easting}, ${position.northing}`)
    return new Map(
      [...spots.values()].flatMap((together) =>
        together.map((tree) => [
          tree,
          together.filter((other) => other !== tree).map(({ proposedTreeId }) => proposedTreeId),
        ]),
      ),
    )
  }, [trees])

  // Drawn from the lowest rating up, so that the highest is on top where marks overlap.
  const drawingOrder = useMemo(
    () => trees.toSorted((a, b) => LEGEND_RATINGS.indexOf(b.rating) - LEGEND_RATINGS.indexOf(a.rating)),
    [trees],
  )

  const pointOf = (tree: PlacedTree) => toPoint(placeOf(tree), view, size)
  const inView = trees.filter((tree) => isInView(pointOf(tree), size))
  const unlabelled = inView.filter((tree) => !labels.get(tree)).length
  const shown = hovered ?? focused
  const shownAt = shown && pointOf(shown)
  const tabStop = lastFocused && trees.includes(lastFocused) ? lastFocused : mainGroup[0]

  function setView(next: SetStateAction<typeof chosenView>) {
    setChosenView(next)
    // The pointer is no longer over the same place.
    setHovered(null)
  }

  function nearestTo({ x, y }: Point, reach: number, among = trees): PlacedTree | null {
    let nearest: PlacedTree | null = null
    for (const tree of among) {
      const point = pointOf(tree)
      const distance = Math.hypot(point.x - x, point.y - y)
      if (distance > reach) continue
      reach = distance
      nearest = tree
    }
    return nearest
  }

  function zoom(factor: number, about: Point) {
    setView(zoomView(view, factor, about, size, positions))
  }

  /**
   * Zooms on a tree that can be seen, because the middle may be the gap between two groups: the one
   * last focused, or the nearest to the middle. Zooming in brings it to the middle.
   */
  function zoomToTree(factor: number) {
    const middle = { x: size.width / 2, y: size.height / 2 }
    const tree = lastFocused && inView.includes(lastFocused) ? lastFocused : nearestTo(middle, Infinity, inView)
    const zoomed = zoomView(view, factor, tree ? pointOf(tree) : middle, size, positions)
    setView(tree && factor > 1 ? { ...zoomed, centre: placeOf(tree) } : zoomed)
  }

  function focus(tree: PlacedTree | undefined) {
    if (tree) marks.current.get(tree)?.focus({ preventScroll: true })
  }

  function onFocus(tree: PlacedTree) {
    setHovered(null)
    setFocused(tree)
    setLastFocused(tree)
    if (!isInView(pointOf(tree), size, 20)) setView({ centre: placeOf(tree), metresPerPixel })
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const action = event.shiftKey ? (moves[event.key] ?? actions[event.key]) : actions[event.key]
    if (!action) return
    event.preventDefault()
    action()
  }

  const goBy = (steps: number) => () => focus(trees[(focused ? trees.indexOf(focused) : 0) + steps])
  const move = (x: number, y: number) => () => setView(moveView(view, x, y, positions))
  const moves: Record<string, () => void> = {
    ArrowLeft: move(MOVE_STEP, 0),
    ArrowRight: move(-MOVE_STEP, 0),
    ArrowUp: move(0, MOVE_STEP),
    ArrowDown: move(0, -MOVE_STEP),
  }
  const actions: Record<string, () => void> = {
    ArrowRight: goBy(1),
    ArrowDown: goBy(1),
    ArrowLeft: goBy(-1),
    ArrowUp: goBy(-1),
    Home: () => focus(trees[0]),
    End: () => focus(trees.at(-1)),
    '+': () => zoomToTree(ZOOM_STEP),
    '=': () => zoomToTree(ZOOM_STEP),
    '-': () => zoomToTree(1 / ZOOM_STEP),
    _: () => zoomToTree(1 / ZOOM_STEP),
    '0': () => setView('main group'),
    Escape: () => {
      setHovered(null)
      setFocused(null)
    },
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = pointIn(event.currentTarget, event)
    drag.current = { from: point, last: point, moved: false }
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const point = pointIn(event.currentTarget, event)
    const dragging = drag.current
    if (!dragging) return setHovered(nearestTo(point, REACH))
    if (Math.hypot(point.x - dragging.from.x, point.y - dragging.from.y) > CLICK_WANDER) dragging.moved = true
    if (!dragging.moved) return
    const { x, y } = dragging.last
    setView((latest) =>
      moveView(typeof latest === 'string' ? view : latest, point.x - x, point.y - y, positions),
    )
    dragging.last = point
  }

  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    if (drag.current && !drag.current.moved) {
      const tree = nearestTo(pointIn(event.currentTarget, event), REACH)
      if (tree) focus(tree)
      else if (focused) marks.current.get(focused)?.blur()
    }
    drag.current = null
  }

  // Only with Ctrl or ⌘ held, so that scrolling the page over the plot still scrolls the page.
  // Pinching a trackpad arrives as scrolling with Ctrl held.
  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (!plot.current || !(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    const amount = Math.min(Math.max(event.deltaY, -30), 30)
    zoom(Math.exp(-amount / 80), pointIn(plot.current, event))
  })
  useEffect(() => {
    const element = plot.current
    // React's own wheel listeners can't stop the browser from zooming the whole page.
    const listener = (event: WheelEvent) => onWheel(event)
    element?.addEventListener('wheel', listener, { passive: false })
    return () => element?.removeEventListener('wheel', listener)
  }, [])

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <PlotButton onClick={() => zoomToTree(ZOOM_STEP)}>Zoom in</PlotButton>
        <PlotButton onClick={() => zoomToTree(1 / ZOOM_STEP)}>Zoom out</PlotButton>
        {mainGroup.length < trees.length && (
          <PlotButton onClick={() => setView('main group')}>Main group</PlotButton>
        )}
        <PlotButton onClick={() => setView('all trees')}>All trees</PlotButton>
        <PlotButton
          onClick={() => {
            setMapState('loading')
            setMapWanted(!mapWanted || mapState === 'failed')
          }}
        >
          {!mapWanted ? 'Show map' : mapState === 'failed' ? 'Try the map again' : 'Hide map'}
        </PlotButton>
      </div>
      <div className="relative isolate">
        {mapWanted && mapState !== 'failed' && size.width > 0 && (
          <div className="absolute inset-px -z-10 overflow-hidden rounded-sm">
            <BackgroundMap
              key={mapStyle}
              mapStyle={mapStyle}
              plane={plane}
              view={view}
              onReady={() => setMapState('ready')}
              onFail={() => setMapState('failed')}
            />
          </div>
        )}
        <svg
          ref={plot}
          role="group"
          aria-label="Trees by position, north at the top"
          aria-describedby="tree-plot-help"
          className="block h-[clamp(20rem,58vh,38rem)] w-full cursor-grab touch-pan-y rounded-sm border border-rule select-none active:cursor-grabbing"
          style={{ background: mapShown ? 'none' : PLOT_COLOURS.panel }}
          onKeyDown={onKeyDown}
          // Focus is given to the nearest tree on release instead, and not at all after a drag.
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current = null)}
          onPointerLeave={() => setHovered(null)}
          onDoubleClick={(event) => zoom(ZOOM_STEP, pointIn(event.currentTarget, event))}
        >
          {size.width > 0 &&
            drawingOrder.map((tree) => (
              <g
                key={tree.proposedTreeId}
                ref={(element) => {
                  if (element) marks.current.set(tree, element)
                  else marks.current.delete(tree)
                }}
                transform={translate(pointOf(tree))}
                className="outline-none"
                role="img"
                aria-label={describeTree(tree, samePlace.get(tree) ?? [])}
                tabIndex={tree === tabStop ? 0 : -1}
                onFocus={() => onFocus(tree)}
                onBlur={() => setFocused(null)}
              >
                <RatingMark rating={tree.rating} />
              </g>
            ))}
          <g
            aria-hidden="true"
            className="pointer-events-none"
            fontSize={LABEL_SIZE}
            fontWeight="500"
            textAnchor="middle"
            dominantBaseline="central"
            fill={PLOT_COLOURS.label}
            stroke={PLOT_COLOURS.panel}
            strokeWidth={mapShown && mapStyle === 'satellite' ? 5 : 3}
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {inView.map((tree) => {
              const place = labels.get(tree)
              const at = pointOf(tree)
              return (
                place && (
                  <text key={tree.proposedTreeId} x={at.x + place.x} y={at.y + place.y}>
                    {tree.proposedTreeId}
                  </text>
                )
              )
            })}
          </g>
          {shown && shownAt && (
            <g aria-hidden="true" className="pointer-events-none" transform={translate(shownAt)}>
              <circle r={10} fill={PLOT_COLOURS.panel} stroke={PLOT_COLOURS.ring} strokeWidth={2} />
              <RatingMark rating={shown.rating} />
            </g>
          )}
        </svg>
        {mapWanted && HAS_SATELLITE && (
          <StyleSwitch
            chosen={mapStyle}
            onChoose={(style) => {
              if (style === mapStyle) return
              setMapState('loading')
              setMapStyle(style)
            }}
          />
        )}
        {mapShown && <MapCredit mapStyle={mapStyle} />}
        {shown && shownAt && isInView(shownAt, size) && (
          <TreeCard tree={shown} samePlace={samePlace.get(shown) ?? []} at={shownAt} size={size} />
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <ScaleBar metresPerPixel={metresPerPixel} />
        <p className="text-sm text-ink-soft">
          {unlabelled > 0 && `${unlabelled} of the ${inView.length} trees in view have no room for a label: zoom in to see more.`}
        </p>
      </div>
      {mapWanted && (
        <p className="text-sm text-ink-soft" role="status">
          {mapState === 'loading' && 'Loading the map…'}
          {mapState === 'failed' &&
            (mapStyle === 'map'
              ? 'The map could not be loaded, so the trees are on a plain background. Check your connection, then try again.'
              : 'The satellite pictures could not be loaded, so the trees are on a plain background. Press Map to go back to the map, or try again.')}
          {mapState === 'ready' &&
            `Trees can be about 5 m out on the map. ${ABOUT_STYLE[mapStyle]} can tell roughly which area you look at, but is never sent your files or trees. Hide map stops this, and is remembered.`}
        </p>
      )}
      <p id="tree-plot-help" className="text-sm text-ink-soft">
        <span className="hidden pointer-coarse:inline">
          Tap a tree for its details. Drag sideways to move, and use the buttons to zoom.
        </span>
        <span className="pointer-coarse:hidden">
          Point at a tree for its details. Drag to move, and hold Ctrl (⌘ on a Mac) while scrolling to
          zoom. On the keyboard, press Tab to reach a tree, the arrow keys for the next or previous one,
          + and − to zoom, and Shift with the arrow keys to move.
        </span>
      </p>
    </div>
  )
}

const ABOUT_STYLE: Record<MapStyle, string> = {
  map: 'The map comes from OpenFreeMap, which',
  satellite:
    'The pictures can be a few years old and a little out of place. They come from Esri, which',
}

function StyleSwitch({ chosen, onChoose }: { chosen: MapStyle; onChoose: (style: MapStyle) => void }) {
  return (
    <div
      role="group"
      aria-label="Kind of map"
      className="absolute top-2 right-2 flex overflow-hidden rounded-sm border border-ink bg-white text-sm font-semibold text-ink shadow"
    >
      {(['map', 'satellite'] as const).map((style) => (
        <button
          key={style}
          type="button"
          aria-pressed={style === chosen}
          className="cursor-pointer px-2.5 py-1 -outline-offset-3 aria-pressed:bg-moss aria-pressed:text-white pointer-coarse:px-3 pointer-coarse:py-2.5"
          onClick={() => onChoose(style)}
        >
          {style === 'map' ? 'Map' : 'Satellite'}
        </button>
      ))}
    </div>
  )
}

/** The map's makers ask to be named on it. */
function MapCredit({ mapStyle }: { mapStyle: MapStyle }) {
  const look =
    'absolute right-px bottom-px rounded-tl-sm bg-white/85 px-1.5 py-0.5 text-xs text-ink-soft [&_a]:underline [&_a]:underline-offset-2'
  if (mapStyle === 'satellite') {
    return (
      <p className={look}>
        <a href="https://www.esri.com" target="_blank" rel="noreferrer">Powered by Esri</a>. Esri, Vantor, Earthstar
        Geographics, and the GIS User Community.{' '}
        <a href="https://www.esri.com/en-us/legal/requirements/arcgis-location-platform-agreement" target="_blank" rel="noreferrer">Terms</a>
      </p>
    )
  }
  return (
    <p className={look}>
      <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>{' '}
      <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> Data from{' '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
    </p>
  )
}

function PlotButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="button button-small"
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/** The size of an element in pixels, kept up to date. Zero until it is on the page. */
function useSize(element: { current: Element | null }): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  useEffect(() => {
    const observed = element.current
    if (!observed) return
    const observer = new ResizeObserver(() =>
      setSize({ width: observed.clientWidth, height: observed.clientHeight }),
    )
    observer.observe(observed)
    return () => observer.disconnect()
  }, [element])
  return size
}

function pointIn(element: Element, { clientX, clientY }: { clientX: number; clientY: number }): Point {
  const { left, top } = element.getBoundingClientRect()
  return { x: clientX - left - element.clientLeft, y: clientY - top - element.clientTop }
}

function translate({ x, y }: Point): string {
  return `translate(${x} ${y})`
}
