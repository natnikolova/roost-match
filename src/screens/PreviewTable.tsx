import { OUTPUT_COLUMNS, type OutputRow } from '../pipeline/outputRows.ts'

export function PreviewTable({ rows }: { rows: OutputRow[] }) {
  return (
    <div
      className="max-h-[32rem] overflow-auto rounded-lg border border-slate-300 bg-white"
      tabIndex={0}
      role="region"
      aria-label="Preview of All GLTA"
    >
      <table className="text-left text-sm">
        <thead className="sticky top-0 bg-slate-100">
          <tr>
            {OUTPUT_COLUMNS.map((column) => (
              <th key={column} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-slate-200 align-top">
              {OUTPUT_COLUMNS.map((column) => (
                <td key={column} className="max-w-80 px-3 py-2">
                  {String(row[column] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
