import type { Ref } from 'react'
import oldTree from '../art/old-tree.svg'
import { RoostingBat } from './RoostingBat.tsx'

interface Props {
  awake: boolean
  /** The bats are out flying. */
  flown: boolean
  /** There is an owl about. */
  hiding: boolean
  /** The middle of the knot-hole, which is where the bats fly from. */
  hole: Ref<SVGCircleElement>
  onDisturb: () => void
}

/** The old tree. The artwork in art/oldTree.ts puts the knot-hole at 620, 300. */
export function OldTree({ awake, flown, hiding, hole, onDisturb }: Props) {
  // Out of sight while they are away, so that they climb back into view when they return.
  const pose = hiding || flown ? 'hiding' : awake ? 'awake' : 'asleep'
  return (
    <>
      <div className="old-tree" aria-hidden="true">
        <img src={oldTree} alt="" />
        <svg viewBox="0 0 1000 1000">
          <clipPath id="knot-hole">
            <ellipse cx="620" cy="300" rx="62" ry="80" />
          </clipPath>
          <circle ref={hole} cx="620" cy="300" r="1" fill="none" />
          <g clipPath="url(#knot-hole)" className="roost" data-flown={flown}>
            <g transform="translate(592 326) rotate(-5) scale(.92)">
              <RoostingBat pose={pose} />
            </g>
            <g transform="translate(646 338) rotate(6) scale(.92)">
              <RoostingBat pose={pose} />
            </g>
          </g>
        </svg>
      </div>
      <button
        type="button"
        className="knot-hole"
        aria-label={awake ? 'Let the bats out' : 'Wake the bats'}
        onClick={onDisturb}
      />
    </>
  )
}
