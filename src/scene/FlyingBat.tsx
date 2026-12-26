/** The right wing, spread: the thumb at the wrist, then the long fingers that hold the membrane. */
const WING =
  'M3-9C11-7 18-10 26-19L27.5-21.5 29-19C42-20 56-13 62-3 63-1 61 0 59 .5 54 2 50 5 47.5 9.5 46.5 11 45 11 43.5 10.5 38 9.5 34 11.5 31 16.5 30 18 28.5 18 27 17 20 13.5 12 13 4 16Z'
const ARM_AND_FINGERS = 'M4-6 16-2 27-18.5M27-18.5Q47-16 61-1.5M27-18.5Q41-8 46 10M27-18.5Q32-2 29.5 17'
const TAIL = 'M-4.5 13C-7 18-4 24 0 27 4 24 7 18 4.5 13Z'
const BODY = 'M0-13C5-13 6.8-8 6.6-3 6.4 3 5 10 3 14 2 17-2 17-3 14-5 10-6.4 3-6.6-3-6.8-8-5-13 0-13Z'
const HEAD = 'M0-24C2-24 3-21.5 4.6-19 6.4-16 5.5-11 0-11S-6.4-16-4.6-19C-3-21.5-2-24 0-24Z'
const EAR = 'M1.2-17C.5-23 1.5-33 6-35.5 10-34 9.5-24 5-15.5Z'
const INSIDE_EAR = 'M2.8-18.5C2.6-24 3.6-30.5 6-32.5 7.8-30 7.2-23.5 4.6-18Z'

/**
 * A brown long-eared bat from above, flying up the page: broad wings, and ears nearly as long as
 * its body. Its wings beat only inside `.bats-flying`.
 */
export function FlyingBat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-66 -40 132 72" className={`flying-bat ${className}`} aria-hidden="true">
      <path d={TAIL} className="membrane" />
      <Wing />
      <g transform="scale(-1 1)">
        <Wing />
      </g>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={EAR} className="ear" />
          <path d={INSIDE_EAR} className="inside-ear" />
        </g>
      ))}
      <path d={BODY} className="fur" />
      <path d={HEAD} className="fur" />
    </svg>
  )
}

function Wing() {
  return (
    <g className="wing">
      <path d={WING} className="membrane" />
      <path d={ARM_AND_FINGERS} className="fingers" />
    </g>
  )
}
