import { listOf, rowsNumbered } from '../wording.ts'
import type { FileKind } from './columnsToPick.ts'
import { countKnown, findHeadingRow, hasNeededHeadings, headingsIn } from './headingRow.ts'
import { readCsv } from './readCsv.ts'
import { readExcel, type Workbook } from './readExcel.ts'
import { isEmpty, UnusableFileError, type SourceFile, type Table, type TableRow } from './readTable.ts'

/** A sheet of the file, or all of a CSV file, without its blank rows. */
interface FilledSheet {
  name: string
  rows: TableRow[]
  headingRow: TableRow
}

/** Reads a file into headings and rows, or throws an `UnusableFileError` that says what to do. */
export async function openTable(file: SourceFile, kind: FileKind): Promise<Table> {
  const { sheets, hasHiddenSheets } = await readSheets(file)
  const filledIn = sheets.flatMap(({ name, cells }): FilledSheet[] => {
    const rows = cells
      .map((row, index): TableRow => ({ number: index + 1, cells: row }))
      .filter((row) => !row.cells.every(isEmpty))
    const headingRow = findHeadingRow(rows, kind)
    return headingRow ? [{ name, rows, headingRow }] : []
  })
  if (filledIn.length === 0 && hasHiddenSheets)
    throw new UnusableFileError(
      `${file.name} has nothing on the sheets that are shown, only on hidden ones. Unhide the right sheet in Excel, save the file and select it again.`,
    )

  const { sheet, notices } = chooseSheet(file, filledIn, kind)
  const { headingRow } = sheet
  const rows = sheet.rows.filter(({ number }) => number > headingRow.number)
  if (isCsv(file)) checkRowLengths(file, headingRow, rows)
  if (headingRow !== sheet.rows[0])
    notices.push(
      `The headings of ${file.name} were found in row ${headingRow.number}. The rows above it are left out.`,
    )
  return {
    name: filledIn.length > 1 ? `${file.name} (sheet “${sheet.name}”)` : file.name,
    headings: headingsIn(headingRow),
    rows,
    notices,
  }
}

/** Goes by the name, unless it is an Excel file that was renamed: that is a zip, which starts with PK. */
function isCsv({ name, bytes }: SourceFile): boolean {
  const isZip = [0x50, 0x4b, 3, 4].every((byte, index) => bytes[index] === byte)
  return /\.csv$/i.test(name) && !isZip
}

async function readSheets(file: SourceFile): Promise<Workbook> {
  try {
    return isCsv(file)
      ? { sheets: [{ name: file.name, cells: readCsv(file) }], hasHiddenSheets: false }
      : await readExcel(file.bytes)
  } catch (error) {
    if (error instanceof UnusableFileError) throw error
    throw new UnusableFileError(
      `${file.name} couldn't be read. Open it in Excel, save it as .xlsx or .csv, and select it again.`,
    )
  }
}

/** Takes the one sheet that has the needed headings, or the likeliest one to pick columns from. */
function chooseSheet(
  file: SourceFile,
  sheets: FilledSheet[],
  kind: FileKind,
): { sheet: FilledSheet; notices: string[] } {
  const complete = sheets.filter(({ headingRow }) => hasNeededHeadings(headingRow, kind))
  if (complete.length > 1)
    throw new UnusableFileError(
      `${file.name} has data on several sheets: ${listOf(complete.map(({ name }) => name))}. One file needs one sheet, so save the right one as its own file and select that. If you need them all, put their rows on one sheet.`,
    )
  const sheet = complete[0] ?? likeliestSheet(sheets, kind)
  if (!sheet)
    throw new UnusableFileError(
      `${file.name} is empty. Check it is the right file, or export it again.`,
    )
  if (sheets.length === 1) return { sheet, notices: [] }
  const why = complete[0]
    ? ', because the others don’t have the needed headings'
    : '. If it is the wrong one, save the right sheet as its own file and select that'
  return {
    sheet,
    notices: [`${file.name} has several sheets. Only the sheet “${sheet.name}” was read${why}.`],
  }
}

/** The first sheet, unless another has more headings that are known: it may only be a cover sheet. */
function likeliestSheet(sheets: FilledSheet[], kind: FileKind): FilledSheet | undefined {
  const known = sheets.map(({ headingRow }) => countKnown(headingRow, kind))
  return sheets[known.indexOf(Math.max(...known))]
}

/** A comma inside a value that isn't quoted moves the rest of its row into the wrong columns. */
function checkRowLengths(file: SourceFile, headingRow: TableRow, rows: TableRow[]): void {
  const width = headingRow.cells.findLastIndex((cell) => !isEmpty(cell)) + 1
  const tooLong = rows.filter(({ cells }) => !cells.slice(width).every(isEmpty))
  if (tooLong.length === 0) return
  const one = tooLong.length === 1
  throw new UnusableFileError(
    `${file.name} is damaged: ${rowsNumbered(tooLong.map(({ number }) => number))} ${one ? 'has' : 'have'} more cells than there are headings, usually because a value has a comma in it and isn't in quotation marks. Correct ${one ? 'it' : 'them'}, or export the file again. If the extra cells belong there, give their column a heading.`,
  )
}
