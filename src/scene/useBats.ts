import { useCallback, useEffect, useState } from 'react'
import { prefersStillness } from './motion.ts'

/** One outing: some bats leave the knot-hole, and the two that live there come back. */
export interface Flight {
  id: number
  bats: number
}

/** How many live in the knot-hole. */
export const RESIDENTS = 2
/** How many pour out when a file has been saved. */
const COLONY = 9
/**
 * Left alone for this long after being woken, they nod off again. In milliseconds. What they do
 * meanwhile, in index.css, is timed to be over by then.
 */
const STAY_AWAKE = 20_000

/** What the bats in the knot-hole are up to. */
export function useBats() {
  const [woken, setWoken] = useState(false)
  const [flight, setFlight] = useState<Flight | null>(null)
  /** The rest of the colony stay out hunting by the moon after a save. */
  const [hunting, setHunting] = useState(false)

  useEffect(() => {
    if (!woken || flight) return
    const timer = setTimeout(() => setWoken(false), STAY_AWAKE)
    return () => clearTimeout(timer)
  }, [woken, flight])

  const leave = (bats: number) => {
    if (!prefersStillness()) setFlight((latest) => ({ id: (latest?.id ?? 0) + 1, bats }))
  }

  return {
    woken,
    flight,
    hunting,
    /** The first click on them opens their eyes, and the next sends them out. */
    disturb: () => {
      if (flight) return
      if (woken) leave(RESIDENTS)
      else setWoken(true)
    },
    celebrate: () => {
      setHunting(true)
      leave(COLONY)
    },
    stopHunting: useCallback(() => setHunting(false), []),
    /** Back in the hole, they go to sleep again. */
    settle: useCallback(() => {
      setFlight(null)
      setWoken(false)
    }, []),
  }
}
