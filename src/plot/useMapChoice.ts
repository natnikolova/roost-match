import { useState } from 'react'

const KEY = 'roost-match-map'

/** Whether to show the map under the trees. It is remembered for next time in this browser. */
export function useMapChoice(): [boolean, (wanted: boolean) => void] {
  const [wanted, setWanted] = useState(() => remembered() !== 'hidden')
  return [
    wanted,
    (next) => {
      setWanted(next)
      try {
        localStorage.setItem(KEY, next ? 'shown' : 'hidden')
      } catch {
        // The browser doesn't let sites keep anything, so it only lasts until the page is closed.
      }
    },
  ]
}

function remembered(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
