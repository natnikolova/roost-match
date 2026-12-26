import { useCallback, useState } from 'react'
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

/** What the bats in the knot-hole are up to. */
export function useBats() {
  const [woken, setWoken] = useState(false)
  const [flight, setFlight] = useState<Flight | null>(null)
  /** The rest of the colony stay out hunting by the moon after a save. */
  const [hunting, setHunting] = useState(false)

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
