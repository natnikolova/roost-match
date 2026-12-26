import Papa from 'papaparse'
import { OUTPUT_COLUMNS, type OutputRow } from '../pipeline/outputRows.ts'

/** The bytes of a .csv file with the same rows and columns as the Excel sheet. */
export function toCsv(rows: OutputRow[]): Uint8Array<ArrayBuffer> {
  const cells = [[...OUTPUT_COLUMNS], ...rows.map((row) => OUTPUT_COLUMNS.map((column) => row[column]))]
  // Without the byte order mark, Excel misreads accents and symbols.
  return new TextEncoder().encode('\uFEFF' + Papa.unparse(cells, { escapeFormulae: FORMULA_START }))
}

/**
 * Excel runs text that starts like this as a formula, or fails to and shows an error. The CSV
 * writer puts an apostrophe in front, so it opens as text. Numbers stay as they are.
 */
const FORMULA_START = /^\s*(?!-\d+(\.\d+)?$)[=+\-@]/
