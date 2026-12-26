import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { prefersStillness } from './motion.ts'

export interface Visit {
  id: number
  fromLeft: boolean
  /** From 0 to 1, for whatever should differ from one visit to the next. */
  chance: number
}

interface Habits {
  /** Seconds before the first visit, and between one visit and the next: at least, at most. */
  first: [number, number]
  between: [number, number]
  /** Seconds that a visit lasts. */
  lasts: number
  /** Whether this is a good moment. If not, the visitor tries again a little later. */
  welcome?: boolean
}

const TRY_AGAIN = 5

/** An animal that passes by now and then: null while there is none, and a way to keep it for longer. */
export function useVisits({ first, between, lasts, welcome = true }: Habits) {
  const [visit, setVisit] = useState<Visit | null>(null)
  const extraSeconds = useRef(0)
  const isWelcome = useEffectEvent(() => welcome && !document.hidden && !prefersStillness())
  const secondsIn = useEffectEvent((when: 'first' | 'between') => {
    const [least, most] = when === 'first' ? first : between
    return least + Math.random() * (most - least)
  })
  const stay = useEffectEvent(() => lasts)

  useEffect(() => {
    let timer = 0
    let id = 0
    const after = (seconds: number, action: () => void) => {
      timer = window.setTimeout(action, seconds * 1000)
    }
    const arrive = () => {
      if (!isWelcome()) return after(TRY_AGAIN, arrive)
      setVisit({ id: ++id, fromLeft: Math.random() < 0.5, chance: Math.random() })
      extraSeconds.current = 0
      after(stay(), leave)
    }
    const leave = () => {
      if (extraSeconds.current > 0) {
        after(extraSeconds.current, leave)
        extraSeconds.current = 0
        return
      }
      setVisit(null)
      after(secondsIn('between'), arrive)
    }
    after(secondsIn('first'), arrive)
    return () => clearTimeout(timer)
  }, [])

  const linger = useCallback((seconds: number) => {
    extraSeconds.current += seconds
  }, [])

  return [visit, linger] as const
}
