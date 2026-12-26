import type { OutputRow } from '../pipeline/outputRows.ts'
import { fileName } from './fileName.ts'
import { toCsv } from './toCsv.ts'
import { EXCEL_TYPE, toExcel } from './toExcel.ts'

export type Format = 'xlsx' | 'csv'

/** The finished file, ready to be saved. */
export interface OutputFile {
  name: string
  bytes: Uint8Array<ArrayBuffer>
  /** The media type. */
  type: string
}

/** All GLTA in the chosen format, named after the project in the rows and the given date. */
export async function makeFile(rows: OutputRow[], format: Format, date: Date): Promise<OutputFile> {
  const name = `${fileName(rows, date)}.${format}`
  return format === 'csv'
    ? { name, bytes: toCsv(rows), type: 'text/csv' }
    : { name, bytes: await toExcel(rows), type: EXCEL_TYPE }
}
