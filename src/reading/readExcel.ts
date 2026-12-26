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
 * hidden, can't open a workbook that has a chart as a sheet, and gives error cells such as #N/A as
 * blank. So the first two are taken off the list of sheets, and errors are turned into text.
 */
function prepare(bytes: Uint8Array): { prepared: Uint8Array<ArrayBuffer>; hasHiddenSheets: boolean } {
  const files = unzipSync(bytes, { filter: ({ name }) => /\.(xml|rels)$/.test(name) })
  const workbookFile = files[WORKBOOK]
  if (!workbookFile) throw new Error('Not an Excel workbook')
  const links = strFromU8(files['xl/_rels/workbook.xml.rels'] ?? new Uint8Array())
  const parts = (links.match(/<(?:\w+:)?Relationship\s[^>]*>/g) ?? []).map((link) => ({
    id: attribute(link, 'Id'),
    type: attribute(link, 'Type')?.split('/').at(-1) ?? '',
    path: pathInFile(attribute(link, 'Target') ?? ''),
  }))
  const notTables = parts.filter(({ type }) => /.sheet$/i.test(type) && type !== 'worksheet')

  let hasHiddenSheets = false
  const workbook = strFromU8(workbookFile).replace(SHEET_TAG, (tag) => {
    const hidden = /^(very)?hidden$/i.test(attribute(tag, 'state') ?? '')
    hasHiddenSheets ||= hidden
    return hidden || notTables.some(({ id }) => id === attribute(tag, '\\w+:id')) ? '' : tag
  })
  for (const { type, path } of parts) {
    const sheet = type === 'worksheet' ? files[path] : undefined
    if (sheet) files[path] = strToU8(strFromU8(sheet).replace(ERROR_CELL, '$1"str"'))
  }

  // Not compressed, because it is only read once, right away.
  const prepared = zipSync({ ...files, [WORKBOOK]: strToU8(workbook) }, { level: 0 })
  return { prepared, hasHiddenSheets }
}

/** The start of a cell with an error, up to its type. */
const ERROR_CELL = /(<(?:\w+:)?c\s(?:[^>]*\s)?t=)["']e["']/g

function pathInFile(target: string): string {
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`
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
