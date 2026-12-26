import type { Visit } from './useVisits.ts'

const LEG = 'M-4-2C-4 6-2 12-3 17L-4 21H3C4 15 5 6 5-2Z'

/** A pine marten trotting through the undergrowth, small and easy to miss. */
export function PineMarten({ visit }: { visit: Visit }) {
  return (
    <div key={visit.id} className="marten" data-from={visit.fromLeft ? 'left' : 'right'}>
      <svg viewBox="0 0 122 54">
        <Leg x={44} y={31} ahead />
        <Leg x={78} y={31} />
        <g className="marten-body">
          <path className="marten-tail" d="M33 23C22 15 8 18 1 29 0 35 5 37 11 36 21 36 29 34 36 32Z" />
          <path d="M28 24C35 13 50 13 62 17 72 20 80 17 88 12L97 22C91 32 82 35 73 35 60 36 46 40 35 38 26 36 24 29 28 24Z" />
          <path className="marten-bib" d="M90 20C96 24 102 22 106 19 102 28 93 34 84 34 82 29 85 23 90 20Z" />
          <path d="M85 14C88 7 96 4 103 8L115 14C117 17 114 19 109 19 102 23 92 25 87 21Z" />
          <path className="marten-ear" d="M89 9C87 3 90 0 94 1 97 2 98 5 97 8ZM98 7C97 2 100 0 103 2 105 3 105 6 104 8Z" />
          <circle className="marten-eye" cx="105" cy="12" r="1.5" />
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
