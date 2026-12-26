export type Pose = 'asleep' | 'awake' | 'hiding'

/**
 * A brown long-eared bat looking out of the knot-hole. Its long, pointed ears nearly meet in the
 * middle. Asleep, it sweeps them back. Awake, it looks up and they stand tall. Hiding, it sinks into
 * the hole until only its ears and the tops of its eyes show, and keeps looking around.
 */
export function RoostingBat({ pose }: { pose: Pose }) {
  return (
    <g className="roosting-bat" data-pose={pose}>
      <path className="fur-shade" d="M-27 60C-31 30-22 6 0 6S31 30 27 60Z" />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path className="folded-wing" d="M32 62C37 40 34 22 25 15 17 24 9 42 5 62Z" />
          <path className="folded-fingers" d="M25 15C29 30 29 46 27 62M25 15C22 32 18 48 14 62M25 15C24 10 19 9 17 13" />
        </g>
      ))}
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g className="resting-ear">
            <path className="ear" d="M2-13C5-27 16-38 34-43 38-28 33-12 19-2Z" />
            <path className="inside-ear" d="M8-15C11-25 20-33 31-37 32-26 28-15 18-8Z" />
            <path className="ribs" d="M20-32 30-28M15-26 28-21M12-20 24-14" />
          </g>
          <g className="open-ear">
            <path className="ear" d="M1-12C-1-36 7-60 24-76 37-57 38-26 19-2Z" />
            <path className="inside-ear" d="M6-16C5-36 11-54 23-67 31-52 31-28 17-8Z" />
            <path className="ribs" d="M16-56 28-54M11-46 30-44M9-36 30-34M8-26 26-25" />
          </g>
          <path className="tragus" d="M8-9C7-15 9-18 12-19 15-17 16-12 15-7Z" />
        </g>
      ))}
      <path className="fur" d="M0-17C5-19 9-17 13-14 19-11 22-5 21 1 22 5 19 9 17 11 13 16 7 18 0 18S-13 16-17 11C-19 9-22 5-21 1-22-5-19-11-13-14-9-17-5-19 0-17Z" />
      <path className="muzzle" d="M0 0C5 0 7 3 11 6 14 10 10 16 0 16S-14 10-11 6C-7 3-5 0 0 0Z" />
      <path className="nose" d="M-4 6.5C-4 4-1.5 4.5 0 5.5 1.5 4.5 4 4 4 6.5 4 8.5 1.5 8.5 0 7.8-1.5 8.5-4 8.5-4 6.5Z" />
      <path className="mouth" d="M-7 12Q0 15 7 12" />
      <g className="closed-eyes">
        <path d="M-15.5-1Q-12 2-8.5-1M8.5-1Q12 2 15.5-1" />
      </g>
      <g className="open-eyes">
        <circle cx="-12" cy="-1.5" r="3" />
        <circle cx="12" cy="-1.5" r="3" />
        <circle className="glint" cx="-13" cy="-2.6" r=".9" />
        <circle className="glint" cx="11" cy="-2.6" r=".9" />
      </g>
    </g>
  )
}
