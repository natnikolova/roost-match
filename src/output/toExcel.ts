import writeExcelFile from 'write-excel-file/universal-single-thread'
import { OUTPUT_COLUMNS, type OutputRow } from '../pipeline/outputRows.ts'
import type { Cell } from '../reading/readTable.ts'

/** The bytes of an .xlsx file with one sheet, All GLTA, of plain values. */
export async function toExcel(rows: OutputRow[]): Promise<Uint8Array<ArrayBuffer>> {
  const sheet = [
    [...OUTPUT_COLUMNS],
    ...rows.map((row) => OUTPUT_COLUMNS.map((column) => cutToFit(row[column]))),
  ]
  return new Uint8Array(await writeExcelFile(sheet, { sheet: 'All GLTA' }).toArrayBuffer())
}

/** Excel says a file is damaged when a cell has more characters than this. A CSV can hold more. */
const MOST_CHARACTERS = 32_767
const CUT_SHORT = ' [Cut short: too long for a cell in Excel]'

function cutToFit(cell: Cell): Cell {
  if (typeof cell !== 'string' || cell.length <= MOST_CHARACTERS) return cell
  return cell.slice(0, MOST_CHARACTERS - CUT_SHORT.length) + CUT_SHORT
}

export const EXCEL_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
