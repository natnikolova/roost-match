import { headingsOf, type CoordinatePair } from '../reading/coordinateColumns.ts'
import type { Tree } from '../reading/fields.ts'
import { isMissing, readNumber, type Cell } from '../reading/readTable.ts'
import { raiseFlag } from './flags.ts'
import { isOnNationalGrid, toGridReference, type Position } from './gridReference.ts'

/** Why a tree has no usable position, as X, Y and OSGR say it. */
export type NoPosition = 'N/A - tree outside of GB' | 'N/A - missing coordinates'

/** What was recorded for one tree in one pair of columns. */
interface Recorded {
  pair: CoordinatePair
  across: Cell
  up: Cell
  /** Null when either isn't a number. */
  numbers: Position | null
}

/**
 * The pair of columns that holds latitude/longitude instead of British National Grid, if any.
 * It takes more than half of the trees: fewer are faults of their own, for `locateTrees` to flag.
 */
export function findPairInDegrees(trees: Tree[], pairs: CoordinatePair[]): CoordinatePair | undefined {
  const recorded = trees.flatMap((tree) => toUse(recordedFor(tree, pairs)) ?? [])
  const inDegrees = recorded.filter(looksLikeDegrees)
  return inDegrees.length > recorded.length / 2 ? inDegrees[0]?.pair : undefined
}

/**
 * Works out where each tree is from its recorded coordinates: from the best pair of columns or,
 * where that is blank, from the next. Flags the trees with no usable position. Returns what to say
 * on screen about the columns used.
 */
export function locateTrees(trees: Tree[], pairs: CoordinatePair[]): string[] {
  const treesByPair = new Map(pairs.map((pair) => [pair, 0]))
  for (const tree of trees) {
    const recorded = recordedFor(tree, pairs)
    const used = recorded.find(({ numbers }) => numbers !== null)
    if (used) treesByPair.set(used.pair, (treesByPair.get(used.pair) ?? 0) + 1)
    flagUnreadable(tree, pairs, recorded, used)
    tree.position = usablePosition(tree, used)
    flagDistanceBetween(tree, recorded)
  }
  return describePairs([...treesByPair])
}

function usablePosition(tree: Tree, used: Recorded | undefined): Position | NoPosition {
  if (!used?.numbers) return 'N/A - missing coordinates'
  if (isOnNationalGrid(used.numbers) && !isNearOrigin(used.numbers)) return used.numbers
  raiseFlag(tree, 'Tree outside of GB', `Tree outside of GB: recorded at ${asTyped(used)}`)
  return 'N/A - tree outside of GB'
}

function flagUnreadable(
  tree: Tree,
  pairs: CoordinatePair[],
  [first]: Recorded[],
  used: Recorded | undefined,
): void {
  const type = "Coordinates can't be read"
  if (!first) {
    const zeros = pairs.some((pair) => isAtZero(readPair(tree, pair)))
    const what = 'Missing coordinates'
    raiseFlag(tree, what, zeros ? `${what}: recorded as 0, 0` : what)
  }
  else if (!used) raiseFlag(tree, type, `${type}: ${asTyped(first)}`)
  else if (used !== first)
    raiseFlag(tree, type, `${type}: ${asTyped(first)}, so ${headingsOf(used.pair)} used`)
}

/** The two pairs are normally a few metres apart, as one is calculated by hand after the survey. */
const MOST_METRES_APART = 100

function flagDistanceBetween(tree: Tree, [first, second]: Recorded[]): void {
  if (!first?.numbers || !second?.numbers) return
  // X/Y is often in another system, such as latitude/longitude, where the distance means nothing.
  if (isNearOrigin(first.numbers) || isNearOrigin(second.numbers)) return
  if (!isOnNationalGrid(second.numbers)) return
  const metres = Math.hypot(
    first.numbers.easting - second.numbers.easting,
    first.numbers.northing - second.numbers.northing,
  )
  if (metres <= MOST_METRES_APART) return
  raiseFlag(
    tree,
    'The two positions differ',
    `The position in ${headingsOf(first.pair)} is ${distanceText(metres)} from the one in ${headingsOf(second.pair)}, so check which is right`,
  )
}

/** "101 m" or "4.2 km". Rounded up, so that it never says the 100 m that is allowed. */
function distanceText(metres: number): string {
  if (metres < 1000) return `${Math.ceil(metres)} m`
  return `${(metres / 1000).toLocaleString('en-GB', { maximumFractionDigits: 1 })} km`
}

function describePairs([best, next]: [CoordinatePair, number][]): string[] {
  if (!best) return []
  const notice = `Tree positions come from the ${headingsOf(best[0])} columns.`
  if (!next || next[1] === 0) return [notice]
  const trees = next[1] === 1 ? '1 tree without them uses' : `${next[1]} trees without them use`
  return [`${notice} ${trees} the ${headingsOf(next[0])} columns instead.`]
}

/** A tree's usable position, or null if it has none. */
export function positionOf({ position }: Tree): Position | null {
  return typeof position === 'object' ? position : null
}

/** X, Y and OSGR for a tree's rows. */
export function positionCells(tree: Tree): { X: Cell; Y: Cell; OSGR: Cell } {
  const position = positionOf(tree)
  if (!position) {
    const reason = typeof tree.position === 'string' ? tree.position : null
    return { X: reason, Y: reason, OSGR: reason }
  }
  return { X: position.easting, Y: position.northing, OSGR: toGridReference(position) }
}

/** What was recorded for a tree, best pair first, leaving out pairs that are blank, half blank or 0, 0. */
function recordedFor(tree: Tree, pairs: CoordinatePair[]): Recorded[] {
  return pairs
    .map((pair) => readPair(tree, pair))
    .filter((recorded) => !isMissing(recorded.across) && !isMissing(recorded.up) && !isAtZero(recorded))
}

function readPair(tree: Tree, pair: CoordinatePair): Recorded {
  const [across, up] = [tree[pair.across], tree[pair.up]]
  const [easting, northing] = [readNumber(across), readNumber(up)]
  const numbers = easting === null || northing === null ? null : { easting, northing }
  return { pair, across, up, numbers }
}

/** Some tools write 0, 0 for a blank. As a position it is in the open sea. */
function isAtZero({ numbers }: Recorded): boolean {
  return numbers?.easting === 0 && numbers.northing === 0
}

function toUse(recorded: Recorded[]): Recorded | undefined {
  return recorded.find(({ numbers }) => numbers !== null) ?? recorded[0]
}

function looksLikeDegrees({ across, up, numbers }: Recorded): boolean {
  if (!numbers) return [across, up].some((cell) => String(cell).includes('°'))
  return isNearOrigin(numbers)
}

/**
 * Whether both numbers are small enough to be degrees. As metres they would be in the open sea
 * south-west of Scilly, at the corner of the National Grid, so no tree is really there.
 */
function isNearOrigin({ easting, northing }: Position): boolean {
  return Math.abs(easting) <= 180 && Math.abs(northing) <= 180
}

function asTyped({ across, up }: Recorded): string {
  return `${String(across).trim()}, ${String(up).trim()}`
}
