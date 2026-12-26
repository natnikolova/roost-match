import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import readWorkbook from 'read-excel-file/universal-single-thread'
import type { Cell } from './readTable.ts'

export interface Sheet {
  name: string
  cells: Cell[][]
}

export interface Workbook {
  /** The sheets that Excel shows, in order. */
  sheets: Sheet[]
  hasHiddenSheets: boolean
}

export async function readExcel(bytes: Uint8Array): Promise<Workbook> {
  const { prepared, hasHiddenSheets } = prepare(bytes)
  const sheets = await readWorkbook(prepared, { trim: false })
  return {
    sheets: sheets.map(({ sheet, data }) => ({
      name: sheet,
      cells: data.map((row) => row.map((cell) => (cell instanceof Date ? dateText(cell) : cell))),
    })),
    hasHiddenSheets,
  }
}

const WORKBOOK = 'xl/workbook.xml'
const SHEET_TAG = /<(?:\w+:)?sheet(?:\s+[\w:]+\s*=\s*(?:"[^"]*"|'[^']*'))*\s*(?:\/>|>\s*<\/(?:\w+:)?sheet>)/g

/**
 * An .xlsx file is a zip of XML files. The library that reads it doesn't say which sheets are
 * hidden, and can't open a workbook that has a chart as a sheet, so those are taken off its list
 * of sheets first.
 */
function prepare(bytes: Uint8Array): { prepared: Uint8Array<ArrayBuffer>; hasHiddenSheets: boolean } {
  const files = unzipSync(bytes, { filter: ({ name }) => /\.(xml|rels)$/.test(name) })
  const workbookFile = files[WORKBOOK]
  if (!workbookFile) throw new Error('Not an Excel workbook')
  const links = strFromU8(files['xl/_rels/workbook.xml.rels'] ?? new Uint8Array())
  const charts = (links.match(/<(?:\w+:)?Relationship\s[^>]*>/g) ?? [])
    .filter((link) => /\/(chart|dialog|xlMacro|xlIntlMacro)sheet$/i.test(attribute(link, 'Type') ?? ''))
    .map((link) => attribute(link, 'Id'))

  let hasHiddenSheets = false
  const workbook = strFromU8(workbookFile).replace(SHEET_TAG, (tag) => {
    const hidden = /^(very)?hidden$/i.test(attribute(tag, 'state') ?? '')
    hasHiddenSheets ||= hidden
    return hidden || charts.includes(attribute(tag, '\\w+:id')) ? '' : tag
  })
  // Not compressed, because it is only read once, right away.
  const prepared = zipSync({ ...files, [WORKBOOK]: strToU8(workbook) }, { level: 0 })
  return { prepared, hasHiddenSheets }
}

function attribute(tag: string, name: string): string | undefined {
  const [, double, single] = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag) ?? []
  return double ?? single
}

/** Dates become text that sorts in date order: 2026-03-02, or 2026-03-02 14:05:09. */
function dateText(date: Date): string {
  const nearestSecond = new Date(Math.round(date.getTime() / 1000) * 1000)
  return nearestSecond.toISOString().slice(0, 19).replace('T', ' ').replace(' 00:00:00', '')
}
