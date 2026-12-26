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

/** Whether a cell holds nothing at all, or only spaces. */
export function isEmpty(cell: Cell): boolean {
  return cell === null || String(cell).trim() === ''
}

/** Reads a number, also when it is text with spaces or with commas between the thousands. */
export function readNumber(cell: Cell): number | null {
  if (typeof cell === 'number') return cell
  const text = String(cell).replace(/\s/g, '')
  const isNumber = /^[+-]?(\d+|\d{1,3}(,\d{3})+)(\.\d*)?$/.test(text)
  return isNumber ? Number(text.replaceAll(',', '')) : null
}

/** Whether the cell holds an error, such as #N/A from a failed lookup, instead of a value. */
export function isExcelError(cell: Cell): boolean {
  return /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!|SPILL!|CALC!|FIELD!|BLOCKED!|CONNECT!|UNKNOWN!|BUSY!|GETTING_DATA)$/i.test(
    String(cell ?? '').trim(),
  )
}

/** A file's cells, exactly as exported: one heading row, then the data rows. */
export interface Table {
  /** What to call it in a message: the file's name, with the sheet's where there are several. */
  name: string
  headings: string[]
  rows: TableRow[]
  /** What to say on screen about how it was read. */
  notices: string[]
}

/** What to call a column on screen: its heading or, without one, its letter in Excel. */
export function columnName(table: Pick<Table, 'headings'>, column: number): string {
  return table.headings[column]?.trim() || `Column ${columnLetters(column)} (no heading)`
}

/** What Excel calls a column: A for 0, AA for 26. */
export function columnLetters(column: number): string {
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
