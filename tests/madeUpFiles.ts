import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import writeExcelFile from 'write-excel-file/universal-single-thread'
import type { MadeUpRow } from '../samples/files.ts'
import type { SourceFile } from '../src/reading/readTable.ts'

/** A CSV file with exactly this text. */
export function csvOf(name: string, text: string): SourceFile {
  return { name, bytes: new TextEncoder().encode(text) }
}

export interface MadeUpSheet {
  sheet: string
  rows: MadeUpRow[]
  /** How Excel marks a sheet that isn't shown. A very hidden one can't be unhidden from its menus. */
  state?: 'hidden' | 'veryHidden'
}

/** A workbook with several sheets, some of them possibly hidden. */
export async function workbookOf(name: string, sheets: MadeUpSheet[]): Promise<SourceFile> {
  const contents = sheets.map(({ sheet, rows }) => {
    const headings = Object.keys(rows[0] ?? {})
    return { sheet, data: [headings, ...rows.map((row) => headings.map((heading) => row[heading] ?? null))] }
  })
  const bytes = new Uint8Array(await writeExcelFile(contents).toArrayBuffer())
  return editFile({ name, bytes }, 'xl/workbook.xml', (xml) =>
    sheets.reduce(
      (edited, { sheet, state }) =>
        state ? edited.replace(`name="${sheet}"`, `name="${sheet}" state="${state}"`) : edited,
      xml,
    ),
  )
}

/** Turns text cells of the first sheet that hold only an error, such as #N/A, into error cells. */
export function withErrorCells(file: SourceFile): SourceFile {
  const { 'xl/sharedStrings.xml': strings } = unzipSync(file.bytes)
  const texts = [...strFromU8(strings ?? new Uint8Array()).matchAll(/<si>.*?<t[^>]*>(.*?)<\/t>.*?<\/si>/gs)]
  return editFile(file, 'xl/worksheets/sheet1.xml', (xml) =>
    xml.replace(/ t="s"([^>]*)><v>(\d+)<\/v>/g, (cell, rest: string, index: string) => {
      const text = texts[Number(index)]?.[1] ?? ''
      return text.startsWith('#') ? ` t="e"${rest}><v>${text}</v>` : cell
    }),
  )
}

function editFile(file: SourceFile, path: string, edit: (xml: string) => string): SourceFile {
  const contents = unzipSync(file.bytes)
  const before = strFromU8(contents[path] ?? new Uint8Array())
  const after = edit(before)
  return { ...file, bytes: zipSync({ ...contents, [path]: strToU8(after) }) }
}
