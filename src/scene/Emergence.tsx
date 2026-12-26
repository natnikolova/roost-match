import { useEffect, useRef, type RefObject } from 'react'
import { FlyingBat } from './FlyingBat.tsx'
import { flightPath, homewardPath } from './flightPath.ts'
import { RESIDENTS, type Flight } from './useBats.ts'

/** All times are in milliseconds. */
const BETWEEN_BATS = 190
const SHORTEST_FLIGHT = 2700
const LONGEST_FLIGHT = 3300
const AWAY = 3500
const WAY_HOME = 2800
const BETWEEN_RETURNS = 450

interface Props {
  flight: Flight | null
  hole: RefObject<SVGCircleElement | null>
  /** The bats that live in the hole are back in it. */
  onHome: () => void
}

/** Bats that fly out of the knot-hole and away. A little later, the two that live there come home. */
export function Emergence({ flight, hole, onHome }: Props) {
  const sky = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!flight || !sky.current) return
    const flown: Animation[] = []
    const bats = [...sky.current.children]
    /** Measured at the start of each leg, because the page may have been scrolled or resized. */
    const measure = () => {
      const place = hole.current?.getBoundingClientRect()
      return [{ x: place?.left ?? 0, y: place?.top ?? 0 }, { width: innerWidth, height: innerHeight }] as const
    }
    const allLanded = () => Promise.all(flown.map(({ finished }) => finished))

    const outing = async () => {
      const [from, screen] = measure()
      bats.forEach((bat, index) =>
        flown.push(
          bat.animate(flightPath(from, screen, index), {
            delay: index * BETWEEN_BATS,
            duration: SHORTEST_FLIGHT + Math.random() * (LONGEST_FLIGHT - SHORTEST_FLIGHT),
          }),
        ),
      )
      await allLanded()
      const [to, screenNow] = measure()
      bats.slice(0, RESIDENTS).forEach((bat, index) =>
        flown.push(
          bat.animate(homewardPath(to, screenNow, index), {
            delay: AWAY + index * BETWEEN_RETURNS,
            duration: WAY_HOME,
          }),
        ),
      )
      await allLanded()
      onHome()
    }
    // Cancelling rejects, which only means that a new outing has begun or the page has gone.
    outing().catch(() => {})
    return () => flown.forEach((animation) => animation.cancel())
  }, [flight, hole, onHome])

  return (
    <div ref={sky} className="emergence bats-flying" aria-hidden="true">
      {Array.from({ length: flight?.bats ?? 0 }, (_, index) => (
        <div key={index}>
          <FlyingBat />
        </div>
      ))}
    </div>
  )
}
