import writeExcelFile from 'write-excel-file/universal-single-thread'
import { OUTPUT_COLUMNS, type OutputRow } from '../pipeline/outputRows.ts'

/** The bytes of an .xlsx file with one sheet, All GLTA, of plain values. */
export async function toExcel(rows: OutputRow[]): Promise<Uint8Array<ArrayBuffer>> {
  const sheet = [[...OUTPUT_COLUMNS], ...rows.map((row) => OUTPUT_COLUMNS.map((column) => row[column]))]
  return new Uint8Array(await writeExcelFile(sheet, { sheet: 'All GLTA' }).toArrayBuffer())
}

export const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
