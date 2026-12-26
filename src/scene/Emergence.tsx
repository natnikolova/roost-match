import { useEffect, useRef, type RefObject } from 'react'
import { FlyingBat } from './FlyingBat.tsx'
import { flightPath } from './flightPath.ts'

const BATS = 9
/** Everything has landed out of sight within 5 seconds, so nothing needs a way to pause it. */
const BETWEEN_BATS = 190
const SHORTEST_FLIGHT = 2700
const LONGEST_FLIGHT = 3300

/** Bats that fly out of the knot-hole and away, once each time `flight` changes from 0. */
export function Emergence({ flight, hole }: { flight: number; hole: RefObject<SVGCircleElement | null> }) {
  const sky = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (flight === 0 || !hole.current || !sky.current) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { left, top } = hole.current.getBoundingClientRect()
    const screen = { width: innerWidth, height: innerHeight }
    const flights = [...sky.current.children].map((bat, index) =>
      bat.animate(flightPath({ x: left, y: top }, screen, index), {
        delay: index * BETWEEN_BATS,
        duration: SHORTEST_FLIGHT + Math.random() * (LONGEST_FLIGHT - SHORTEST_FLIGHT),
      }),
    )
    const { current } = sky
    current.classList.add('bats-flying')
    void Promise.allSettled(flights.map(({ finished }) => finished)).then(() => {
      if (flights.every(({ playState }) => playState === 'finished')) current.classList.remove('bats-flying')
    })
    return () => flights.forEach((flown) => flown.cancel())
  }, [flight, hole])

  return (
    <div ref={sky} className="emergence" aria-hidden="true">
      {Array.from({ length: BATS }, (_, index) => (
        <div key={index}>
          <FlyingBat />
        </div>
      ))}
    </div>
  )
}
