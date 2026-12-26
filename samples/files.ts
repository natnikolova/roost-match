import Papa from 'papaparse'
import writeExcelFile from 'write-excel-file/universal-single-thread'

/** One made-up row: heading → value. The first row's keys become the file's headings. */
export type MadeUpRow = Record<string, string | number | Date | null>

export interface MadeUpFile {
  name: string
  bytes: Uint8Array
}

export async function madeUpExcelFile(name: string, rows: MadeUpRow[]): Promise<MadeUpFile> {
  const headings = Object.keys(rows[0] ?? {})
  const cells = rows.map((row) => headings.map((heading) => row[heading] ?? null))
  const buffer = await writeExcelFile([headings, ...cells], {
    dateFormat: 'dd/mm/yyyy hh:mm:ss',
  }).toArrayBuffer()
  return { name, bytes: new Uint8Array(buffer) }
}

export function madeUpCsvFile(name: string, rows: MadeUpRow[]): MadeUpFile {
  return { name, bytes: new TextEncoder().encode(Papa.unparse(rows)) }
}
