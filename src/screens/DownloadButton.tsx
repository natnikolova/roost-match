import { useState } from 'react'
import { download } from '../output/download.ts'
import { EXCEL_TYPE, toExcel } from '../output/toExcel.ts'
import type { OutputRow } from '../pipeline/outputRows.ts'

export function DownloadButton({ rows }: { rows: OutputRow[] }) {
  const [failed, setFailed] = useState(false)

  async function save() {
    try {
      download('All GLTA.xlsx', await toExcel(rows), EXCEL_TYPE)
      setFailed(false)
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
  }

  return (
    <div>
      <button
        type="button"
        className="rounded-md bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-700"
        onClick={() => void save()}
      >
        Download Excel file
      </button>
      {failed && (
        <p className="mt-2 text-sm text-red-800" role="alert">
          The Excel file couldn't be made. Please try again.
        </p>
      )}
    </div>
  )
}
