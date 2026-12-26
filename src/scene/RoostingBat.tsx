/**
 * A brown long-eared bat looking out of the knot-hole. Asleep, it folds its long ears down. Awake,
 * it looks up and they unfold.
 */
export function RoostingBat({ awake }: { awake: boolean }) {
  return (
    <g className="roosting-bat" data-awake={awake}>
      <path className="fur-shade" d="M-27 60C-31 30-22 6 0 6S31 30 27 60Z" />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g className="folded-ear">
            <path className="ear" d="M8-13C18-20 31-15 38-1 41 6 37 11 31 7 25 1 17-3 12-4Z" />
            <path className="ribs" d="M18-13 19-6M25-11 24-3M32-6 29 1" />
          </g>
          <g className="open-ear">
            <path className="ear" d="M0-13C-1-40 6-66 20-70 34-64 36-28 18-3Z" />
            <path className="inside-ear" d="M5-17C5-38 11-58 20-63 28-56 29-30 16-9Z" />
            <path className="ribs" d="M11-50 26-52M8-42 28-44M7-34 27-35M7-26 25-27" />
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
