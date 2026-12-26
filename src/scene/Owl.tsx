import type { CSSProperties } from 'react'
import type { Visit } from './useVisits.ts'

const WING = 'M19-7C24-26 17-48-2-60-10-65-17-62-21-60-27-61-32-57-34-51-39-49-41-43-39-37-37-22-27-8-15 1Z'
const FEATHERS = 'M8-6C10-24 4-42-9-56M0-3C-1-20-10-38-23-52M-8-1C-12-14-21-28-33-41'

/** A tawny owl crossing the sky. Bats have good reason to hide from it. */
export function Owl({ visit }: { visit: Visit }) {
  return (
    <div
      key={visit.id}
      className="owl"
      data-from={visit.fromLeft ? 'left' : 'right'}
      style={{ '--height': `${(5 + visit.chance * 13).toFixed(1)}vh` } as CSSProperties}
    >
      <svg viewBox="-68 -68 128 118">
        <g className="owl-wing far-wing" transform="translate(9 -1)">
          <path d={WING} />
        </g>
        <path className="owl-tail" d="M-26 0-57-1C-61 3-61 12-56 16L-24 14Z" />
        <path className="owl-body" d="M-34 5C-20-9 6-15 26-13 40-10 42 8 30 14 10 22-16 20-34 11Z" />
        <path className="owl-flecks" d="M-18 10l5 1M-6 13l5 0M6 13l5-1M-12 5l5 0M0 7l5 0M12 7l5-1" />
        <circle className="owl-body" cx="33" cy="-6" r="16.5" />
        <path className="owl-face" d="M36-1C31 9 20 5 21-6 22-16 33-17 36-9 39-17 49-15 49-6 49 5 40 9 36-1Z" />
        <circle className="owl-eye" cx="29.5" cy="-6" r="3.2" />
        <circle className="owl-eye" cx="42" cy="-6" r="3.2" />
        <path className="owl-beak" d="M34-4 38-4 36 3Z" />
        <g className="owl-wing">
          <path d={WING} />
          <path className="owl-feathers" d={FEATHERS} />
        </g>
      </svg>
    </div>
  )
}
