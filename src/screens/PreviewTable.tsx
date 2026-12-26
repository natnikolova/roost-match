import { memo, type CSSProperties } from 'react'
import { OUTPUT_COLUMNS, type OutputColumn, type OutputRow } from '../pipeline/outputRows.ts'

/** In sixteenths of a rem, so that they grow with the text: wide enough for the heading and for what each column usually holds. */
const WIDTHS: Record<OutputColumn, number> = {
  'Project': 150,
  'Tree ID': 84,
  'Proposed Tree ID': 104,
  'OBJECTID': 104,
  'Tree Species': 130,
  'Tree Description': 240,
  'DBH_cm': 88,
  'Tree_safety_comment': 210,
  'Indicative Tree PRF': 112,
  'Feature Reference': 104,
  'Feature Description': 150,
  'Feature Height': 90,
  'Feature Orientation': 112,
  'Feature PRF': 110,
  'GLTA Hibernation': 116,
  'GLTA Feature Location': 260,
  'GLTA Possible to Climb': 118,
  'GLTA Evidence': 170,
  'GLTA Limitations': 230,
  'GLTA Notes': 380,
  'X': 116,
  'Y': 116,
  'OSGR': 150,
  'Missing information': 380,
}

/** The columns that say which tree a row is about. They stay in view while scrolling sideways. */
const KEPT_IN_VIEW: OutputColumn[] = ['Tree ID', 'Proposed Tree ID', 'OBJECTID']

const widthOf = (columns: readonly OutputColumn[]) =>
  `${columns.reduce((total, column) => total + WIDTHS[column], 0) / 16}rem`

/** Every row of All GLTA. Remembered, because there can be thousands of cells. */
export const PreviewTable = memo(function PreviewTable({ rows }: { rows: OutputRow[] }) {
  const shaded = shadeByTree(rows)
  return (
    <section aria-labelledby="preview" className="col-span-full min-w-0">
      <h3 id="preview" className="font-display text-2xl leading-none font-bold">
        Preview of All GLTA
      </h3>
      <p className="mt-2 text-ink-soft">
        Every row, as it will be saved. Scroll sideways for the rest of the columns: the IDs stay in
        view. Long notes are shortened here, but not in the file.
      </p>
      <div
        className="mt-3 max-h-[min(70vh,44rem)] overflow-auto rounded-sm border border-rule bg-white"
        tabIndex={0}
        role="region"
        aria-labelledby="preview"
      >
        <table className="preview text-left text-sm tabular-nums" style={{ width: widthOf(OUTPUT_COLUMNS) }}>
          <colgroup>
            {OUTPUT_COLUMNS.map((column) => (
              <col key={column} style={{ width: widthOf([column]) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {OUTPUT_COLUMNS.map((column) => (
                <th key={column} scope="col" {...keptInView(column)}>
                  {column.replaceAll('_', '_\u200b')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className={shaded[index] ? 'shaded' : undefined}>
                {OUTPUT_COLUMNS.map((column) => (
                  <td key={column} {...keptInView(column)}>
                    <PreviewCell text={String(row[column] ?? '')} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
})

/** Longer than this may not fit in the lines a cell shows, so pointing at it shows all of it. */
const LONG_TEXT = 90

function PreviewCell({ text }: { text: string }) {
  return (
    <div className="line-clamp-3" title={text.length > LONG_TEXT ? text : undefined}>
      {text}
    </div>
  )
}

function keptInView(column: OutputColumn) {
  const place = KEPT_IN_VIEW.indexOf(column)
  if (place === -1) return {}
  return {
    className: place === KEPT_IN_VIEW.length - 1 ? 'kept last-kept' : 'kept',
    style: { '--kept-at': widthOf(KEPT_IN_VIEW.slice(0, place)) } as CSSProperties,
  }
}

/** Shades every other tree, so that a tree's rows can be seen to belong together. */
function shadeByTree(rows: OutputRow[]): boolean[] {
  let shade = false
  return rows.map((row, index) => {
    const before = rows[index - 1]
    if (before && KEPT_IN_VIEW.some((column) => before[column] !== row[column])) shade = !shade
    return shade
  })
}
