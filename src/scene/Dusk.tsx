import moon from '../art/moon.svg'
import woods from '../art/woods.svg'
import { FlyingBat } from './FlyingBat.tsx'
import { Owl } from './Owl.tsx'
import { PineMarten } from './PineMarten.tsx'
import { useVisits, type Visit } from './useVisits.ts'

/** Across and down, as a share of the sky, and how big. None are behind the title. */
const STARS = [
  [38, 24, 1.6], [43, 7, 1], [47, 40, 1.2], [51, 17, 1], [64, 14, 1.4], [67, 46, 1], [71, 28, 1], [76, 58, 1.4],
  [83, 12, 1], [91, 34, 1.3], [96, 9, 1],
] as const

/** Where some of the colony are left hunting once they have all flown. */
const FAR_BATS = ['far-bat-1', 'far-bat-2', 'far-bat-3']

/** The sky, the moon and the wood. It stays put behind the page and says nothing. */
export function Dusk({ colonyOut, owl }: { colonyOut: boolean; owl: Visit | null }) {
  const [marten, keepMarten] = useVisits({ first: [12, 25], between: [45, 110], lasts: 15 })
  return (
    <div className="dusk" aria-hidden="true">
      <svg className="stars">
        {STARS.map(([x, y, radius]) => (
          <circle key={x} cx={`${x}%`} cy={`${y}%`} r={radius} />
        ))}
      </svg>
      <div className="moonshine" />
      <img className="moon" src={moon} alt="" />
      {owl && <Owl visit={owl} />}
      <img className="woods" src={woods} alt="" />
      {marten && <PineMarten key={marten.id} visit={marten} onStop={keepMarten} />}
      <div className="far-bats" data-out={colonyOut}>
        {FAR_BATS.map((name) => (
          <FlyingBat key={name} className={name} />
        ))}
      </div>
    </div>
  )
}
