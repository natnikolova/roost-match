import { useMemo } from 'react'
import type { Position } from '../pipeline/gridReference.ts'
import type { TreeSummary } from '../pipeline/treeSummaries.ts'
import { PlotArea } from './PlotArea.tsx'
import { Legend } from './RatingMark.tsx'

/** A tree that can be drawn. */
export interface PlacedTree extends TreeSummary {
  position: Position
}

const byNumber = new Intl.Collator('en-GB', { numeric: true })

/** Where the project's trees are, to check odd positions and the numbering at a glance. */
export function TreePlot({ trees }: { trees: TreeSummary[] }) {
  const placed = useMemo(
    () => trees.filter(hasPosition).sort((a, b) => byNumber.compare(a.proposedTreeId, b.proposedTreeId)),
    [trees],
  )
  const notDrawn = trees.length - placed.length
  const farAway = placed.filter((tree) => tree.farAway)

  return (
    <section aria-labelledby="tree-plot" className="space-y-3 rounded-lg border border-slate-300 bg-white p-4">
      <div className="space-y-1">
        <h2 id="tree-plot" className="font-semibold">
          Tree plot
        </h2>
        <p className="text-sm text-slate-700">
          {count(placed.length)} drawn by position and labelled with {placed.length === 1 ? 'its' : 'their'}{' '}
          Proposed Tree {placed.length === 1 ? 'ID' : 'IDs'}.{' '}
          {notDrawn > 0 && (
            <strong className="font-medium text-slate-900">
              {count(notDrawn)} {notDrawn === 1 ? 'is' : 'are'} not drawn, because {notDrawn === 1 ? 'it has' : 'they have'} no usable position.
            </strong>
          )}
        </p>
        {farAway.length > 0 && farAway.length < placed.length && (
          <p className="text-sm text-slate-700">
            <strong className="font-medium text-slate-900">
              {count(farAway.length)} {farAway.length === 1 ? 'is' : 'are'} more than 50 km from the middle of the
              project
            </strong>{' '}
            ({firstFew(farAway)}), so the plot starts on the main group. Press All trees to see everything.
          </p>
        )}
      </div>
      {placed.length > 0 && (
        <>
          <Legend />
          <PlotArea trees={placed} />
        </>
      )}
    </section>
  )
}

function hasPosition(tree: TreeSummary): tree is PlacedTree {
  return tree.position !== null
}

function count(trees: number): string {
  return `${trees} ${trees === 1 ? 'tree' : 'trees'}`
}

function firstFew(trees: PlacedTree[]): string {
  const ids = trees.slice(0, 5).map(({ proposedTreeId }) => proposedTreeId)
  return ids.join(', ') + (trees.length > ids.length ? ` and ${trees.length - ids.length} more` : '')
}
