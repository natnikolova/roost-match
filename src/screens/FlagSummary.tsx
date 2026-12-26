import type { FlagGroup, FlaggedTree } from '../pipeline/flags.ts'
import { FLAG_TYPES } from '../pipeline/flagTypes.ts'

/** Every type of flag on one line each, which opens to show its trees. */
export function FlagSummary({ groups }: { groups: FlagGroup[] }) {
  return (
    <section aria-labelledby="flags">
      <h3 id="flags" className="font-display text-2xl leading-none font-bold">
        Things to check
      </h3>
      {groups.length === 0 ? (
        <p className="mt-2 text-ink-soft">Nothing to check.</p>
      ) : (
        <>
          <p className="mt-2 text-ink-soft">
            Anything that is missing, looks wrong or was changed. Open one to see its trees. The saved
            file says the same for each row, in its Missing information column.
          </p>
          <ul className="mt-3 border-t border-rule">
            {groups.map((group) => (
              <li key={group.type} className="border-b border-rule">
                <FlagLine {...group} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function FlagLine({ type, rows, trees }: FlagGroup) {
  // Tree IDs are TBC on every tree or on none, and TBC is no help in finding one.
  const hasTreeIds = trees.some(({ treeId }) => treeId !== 'TBC')
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-baseline gap-x-3 px-1 py-2 hover:bg-paper-shade [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 10 10" className="size-2.5 shrink-0 group-open:rotate-90" aria-hidden="true">
          <path d="M2 0 9 5 2 10Z" fill="currentColor" />
        </svg>
        <span className="min-w-0 grow">
          <span className="block font-medium">{type}</span>
          <span className="block max-w-[80ch] text-sm text-ink-soft">{FLAG_TYPES[type]}</span>
        </span>
        <span className="shrink-0 text-sm whitespace-nowrap text-ink-soft tabular-nums">
          {count(rows, 'row')}, {count(trees.length, 'tree')}
        </span>
      </summary>
      <div className="mb-3 max-h-72 overflow-auto rounded-sm border border-rule bg-white" tabIndex={0} role="region" aria-label={`Trees: ${type}`}>
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="sticky top-0 bg-paper-shade">
            <tr>
              {['Proposed Tree ID', ...(hasTreeIds ? ['Tree ID'] : []), 'OBJECTID'].map((heading) => (
                <th key={heading} scope="col" className="px-3 py-1.5 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trees.map((tree) => (
              <FlaggedTreeLine key={tree.rowNumber} tree={tree} hasTreeId={hasTreeIds} />
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function FlaggedTreeLine({ tree, hasTreeId }: { tree: FlaggedTree; hasTreeId: boolean }) {
  return (
    <tr className="border-t border-paper-shade">
      <td className="px-3 py-1 font-semibold">{tree.proposedTreeId}</td>
      {hasTreeId && <td className="px-3 py-1">{tree.treeId}</td>}
      <td className="px-3 py-1">{tree.objectId ?? `none (row ${tree.rowNumber} of the tree file)`}</td>
    </tr>
  )
}

function count(number: number, noun: string): string {
  return `${number} ${noun}${number === 1 ? '' : 's'}`
}
