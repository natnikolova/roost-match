import { useEffect, useState } from 'react'
import type { Visit } from './useVisits.ts'

const LEG = 'M-4-2C-4 6-2 12-3 17L-4 21H3C4 15 5 6 5-2Z'

/** How long it looks at whoever clicked it, in seconds. */
const LOOKS_FOR = 4

interface Props {
  visit: Visit
  /** It has stopped for this many seconds, so it needs that much longer to get across. */
  onStop: (seconds: number) => void
}

/** A pine marten trotting through the undergrowth, small and easy to miss. Clicked, it stops and looks. */
export function PineMarten({ visit, onStop }: Props) {
  const [looking, setLooking] = useState(false)
  useEffect(() => {
    if (!looking) return
    const timer = setTimeout(() => setLooking(false), LOOKS_FOR * 1000)
    return () => clearTimeout(timer)
  }, [looking])

  const stop = () => {
    if (looking) return
    setLooking(true)
    onStop(LOOKS_FOR)
  }
  return (
    <div className="marten" data-from={visit.fromLeft ? 'left' : 'right'} data-looking={looking} onClick={stop}>
      <svg viewBox="0 0 122 54">
        <Leg x={44} y={31} ahead />
        <Leg x={78} y={31} />
        <g className="marten-body">
          <path className="marten-tail" d="M33 23C22 15 8 18 1 29 0 35 5 37 11 36 21 36 29 34 36 32Z" />
          <path d="M28 24C35 13 50 13 62 17 72 20 80 17 88 12L97 22C91 32 82 35 73 35 60 36 46 40 35 38 26 36 24 29 28 24Z" />
          <path className="marten-bib" d="M90 20C96 24 102 22 106 19 102 28 93 34 84 34 82 29 85 23 90 20Z" />
          <g transform="translate(97 14)">
            <g className="marten-side">
              <path d="M-12 0C-9-7-1-10 6-6L18 0C20 3 17 5 12 5 5 9-5 11-10 7Z" />
              <path className="marten-ear" d="M-8-5C-10-11-7-14-3-13 0-12 1-9 0-6ZM1-7C0-12 3-14 6-12 8-11 8-8 7-6Z" />
              <circle className="marten-eye" cx="8" cy="-2" r="1.5" />
            </g>
            <g className="marten-front">
              <path className="marten-ear" d="M-4-8C-5-15-13-16-14-10-14-6-12-3-9-2ZM4-8C5-15 13-16 14-10 14-6 12-3 9-2Z" />
              <path className="marten-inside-ear" d="M-6-7C-7-12-11-13-12-9-12-7-11-5-9-4ZM6-7C7-12 11-13 12-9 12-7 11-5 9-4Z" />
              <path d="M0-10C7-10 12-6 12 0 11 5 6 7 4 10 2 12-2 12-4 10-6 7-11 5-12 0-12-6-7-10 0-10Z" />
              <path className="marten-muzzle" d="M0 1C3 1 5 4 4 8 3 11-3 11-4 8-5 4-3 1 0 1Z" />
              <path className="marten-eye" d="M-2.2 4C-2 2.8 2 2.8 2.2 4 2 5.6 .8 6.4 0 6.4S-2 5.6-2.2 4Z" />
              <circle className="marten-eye" cx="-5.4" cy="-1.4" r="2" />
              <circle className="marten-eye" cx="5.4" cy="-1.4" r="2" />
              <circle className="glint" cx="-6" cy="-2.1" r=".75" />
              <circle className="glint" cx="4.8" cy="-2.1" r=".75" />
            </g>
          </g>
        </g>
        <Leg x={37} y={32} />
        <Leg x={85} y={31} ahead />
      </svg>
    </div>
  )
}

/** Legs swing in pairs: while one pair is ahead, the other is behind. */
function Leg({ x, y, ahead = false }: { x: number; y: number; ahead?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className={ahead ? 'marten-leg ahead' : 'marten-leg'} d={LEG} />
    </g>
  )
}
