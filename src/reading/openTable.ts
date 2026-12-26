import { readSheet } from 'read-excel-file/universal-single-thread'
import { rowsNumbered } from '../wording.ts'
import type { FileKind } from './columnsToPick.ts'
import { findHeadingRow, headingsIn } from './headingRow.ts'
import { readCsv } from './readCsv.ts'
import {
  isEmpty,
  UnusableFileError,
  type Cell,
  type SourceFile,
  type Table,
  type TableRow,
} from './readTable.ts'

/** Reads a file into headings and rows, or throws an `UnusableFileError` that says what to do. */
export async function openTable(file: SourceFile, kind: FileKind): Promise<Table> {
  const filledIn = (await readCells(file))
    .map((cells, index): TableRow => ({ number: index + 1, cells }))
    .filter(({ cells }) => cells.some((cell) => cell !== null))
  const headingRow = findHeadingRow(filledIn, kind)
  if (!headingRow)
    throw new UnusableFileError(
      `${file.name} is empty. Check it is the right file, or export it again.`,
    )
  const rows = filledIn.filter(({ number }) => number > headingRow.number)
  if (isCsv(file)) checkRowLengths(file, headingRow, rows)
  return { headings: headingsIn(headingRow), rows, notices: describeHeadingRow(file, headingRow, filledIn) }
}

function describeHeadingRow(file: SourceFile, headingRow: TableRow, filledIn: TableRow[]): string[] {
  if (headingRow === filledIn[0]) return []
  return [
    `The headings of ${file.name} were found in row ${headingRow.number}. The rows above it are left out.`,
  ]
}

function isCsv(file: SourceFile): boolean {
  return /\.csv$/i.test(file.name)
}

async function readCells(file: SourceFile): Promise<Cell[][]> {
  try {
    return isCsv(file) ? readCsv(file) : await readExcel(file.bytes)
  } catch (error) {
    if (error instanceof UnusableFileError) throw error
    throw new UnusableFileError(
      `${file.name} couldn't be read. Open it in Excel, save it as .xlsx or .csv, and select it again.`,
    )
  }
}

/** A comma inside a value that isn't quoted moves the rest of its row into the wrong columns. */
function checkRowLengths(file: SourceFile, headingRow: TableRow, rows: TableRow[]): void {
  const width = headingRow.cells.findLastIndex((cell) => !isEmpty(cell)) + 1
  const tooLong = rows.filter(({ cells }) => cells.slice(width).some((cell) => !isEmpty(cell)))
  if (tooLong.length === 0) return
  const one = tooLong.length === 1
  throw new UnusableFileError(
    `${file.name} is damaged: ${rowsNumbered(tooLong.map(({ number }) => number))} ${one ? 'has' : 'have'} more cells than there are headings, usually because a value has a comma in it and isn't in quotation marks. Correct ${one ? 'it' : 'them'}, or export the file again. If the extra cells belong there, give their column a heading.`,
  )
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
