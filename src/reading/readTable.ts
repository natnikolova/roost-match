import { readSheet } from 'read-excel-file/universal-single-thread'
import { readCsv } from './readCsv.ts'

/** A file as chosen by the user, before anything is known about its contents. */
export interface SourceFile {
  name: string
  bytes: Uint8Array
}

export type Cell = string | number | boolean | null

/** Whether nothing was recorded. GIS exports that as a blank cell or as the text <Null>. */
export function isMissing(cell: Cell): boolean {
  return ['', '<null>'].includes(String(cell ?? '').trim().toLowerCase())
}

/** A file's cells, exactly as exported: one heading row, then the data rows. */
export interface Table {
  headings: string[]
  rows: TableRow[]
}

/** What to call a column on screen: its heading or, without one, its letter in Excel. */
export function columnName(table: Table, column: number): string {
  return table.headings[column]?.trim() || `Column ${columnLetters(column)} (no heading)`
}

function columnLetters(column: number): string {
  const before = column < 26 ? '' : columnLetters(Math.floor(column / 26) - 1)
  return before + String.fromCharCode(65 + (column % 26))
}

export interface TableRow {
  /** The row's number in the spreadsheet, for pointing the user to it. */
  number: number
  cells: Cell[]
}

/** A file that can't be used at all. The message says what to do about it. */
export class UnusableFileError extends Error {}

export async function readTable(file: SourceFile): Promise<Table> {
  const [headingRow, ...rows] = (await readCells(file))
    .map((cells, index): TableRow => ({ number: index + 1, cells }))
    .filter(({ cells }) => cells.some((cell) => cell !== null))
  if (!headingRow)
    throw new UnusableFileError(
      `${file.name} is empty. Check it is the right file, or export it again.`,
    )
  return { headings: headingRow.cells.map((heading) => String(heading ?? '')), rows }
}

async function readCells(file: SourceFile): Promise<Cell[][]> {
  try {
    return /\.csv$/i.test(file.name) ? readCsv(file.bytes) : await readExcel(file.bytes)
  } catch {
    throw new UnusableFileError(
      `${file.name} couldn't be read. Open it in Excel, save it as .xlsx or .csv, and select it again.`,
    )
  }
}

async function readExcel(bytes: Uint8Array): Promise<Cell[][]> {
  const sheet = await readSheet(bytes, { trim: false })
  return sheet.map((row) => row.map((cell) => (cell instanceof Date ? dateText(cell) : cell)))
}

/** Dates become text that sorts in date order: 2026-03-02, or 2026-03-02 14:05:09. */
function dateText(date: Date): string {
  const nearestSecond = new Date(Math.round(date.getTime() / 1000) * 1000)
  return nearestSecond.toISOString().slice(0, 19).replace('T', ' ').replace(' 00:00:00', '')
}
