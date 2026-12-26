import type { TreeSummary } from '../pipeline/treeSummaries.ts'
import { isMissing, type Cell } from '../reading/readTable.ts'
import { lookOf } from './look.ts'
import { RatingKey } from './RatingMark.tsx'
import type { Point, Size } from './view.ts'

interface Props {
  tree: TreeSummary
  /** Proposed Tree IDs of other trees recorded at exactly the same place. */
  samePlace: string[]
  /** Where the tree's mark is on the plot. */
  at: Point
  size: Size
}

/** How far the card sits from the middle of the mark. */
const GAP = 16

/** A tree's details, beside its mark on whichever side has more room. */
export function TreeCard({ tree, samePlace, at, size }: Props) {
  const onLeft = at.x > size.width / 2
  const above = at.y > size.height / 2
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10 w-max rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-lg"
      style={{
        maxWidth: Math.min((onLeft ? at.x : size.width - at.x) - GAP, 280),
        ...(onLeft ? { right: size.width - at.x + GAP } : { left: at.x + GAP }),
        ...(above ? { bottom: size.height - at.y - GAP } : { top: at.y - GAP }),
      }}
    >
      <p className="text-base font-semibold">{tree.proposedTreeId}</p>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 [&_dd]:font-medium [&_dd]:break-words [&_dt]:text-slate-600">
        <dt>Tree ID</dt>
        <dd>{shown(tree.treeId)}</dd>
        <dt>OBJECTID</dt>
        <dd>{shown(tree.objectId)}</dd>
        <dt>Species</dt>
        <dd>{shown(tree.species)}</dd>
        <dt>Tree PRF</dt>
        <dd className="flex items-center gap-1.5">
          <RatingKey rating={tree.rating} />
          {lookOf(tree.rating).name}
        </dd>
        <dt>PRFs</dt>
        <dd>{tree.prfs}</dd>
        {samePlace.length > 0 && (
          <>
            <dt>Same place</dt>
            <dd>{samePlace.join(', ')}</dd>
          </>
        )}
      </dl>
    </div>
  )
}

/** What the card shows, in one line, for screen readers. */
export function describeTree(tree: TreeSummary, samePlace: string[]): string {
  return [
    tree.proposedTreeId,
    `Tree ID ${shown(tree.treeId)}`,
    `OBJECTID ${shown(tree.objectId)}`,
    `Species ${shown(tree.species)}`,
    `Indicative Tree PRF ${lookOf(tree.rating).name}`,
    `PRFs ${tree.prfs}`,
    ...(samePlace.length > 0 ? [`Same place as ${samePlace.join(', ')}`] : []),
  ].join('. ')
}

function shown(cell: Cell): string {
  return isMissing(cell) ? 'not recorded' : String(cell).trim()
}
