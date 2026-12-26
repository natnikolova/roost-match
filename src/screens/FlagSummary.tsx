import type { FlagGroup } from '../pipeline/flags.ts'

/** Longer lists of trees start closed, so that every type of flag can be seen at once. */
const TREES_SHOWN_AT_FIRST = 20

export function FlagSummary({ groups }: { groups: FlagGroup[] }) {
  return (
    <section className="rounded-lg border border-slate-300 bg-white p-4">
      <h2 className="font-semibold">Missing information</h2>
      {groups.length === 0 ? (
        <p className="mt-1 text-slate-700">Nothing to check: no row has a flag.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-700">
            Each row's flags are also in the Missing information column of the file.
          </p>
          <ul className="mt-3 space-y-3">
            {groups.map(({ type, rows, trees }) => (
              <li key={type}>
                <details open={trees.length <= TREES_SHOWN_AT_FIRST}>
                  <summary className="cursor-pointer">
                    <span className="font-medium">{type}</span>: {count(rows, 'row')},{' '}
                    {count(trees.length, 'tree')}
                  </summary>
                  <p className="mt-1 pl-4 text-sm break-words text-slate-700">
                    By OBJECTID: {trees.join(', ')}
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function count(number: number, noun: string): string {
  return `${number} ${noun}${number === 1 ? '' : 's'}`
}
