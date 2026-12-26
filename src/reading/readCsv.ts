import Papa from 'papaparse'
import { UnusableFileError, type Cell, type SourceFile } from './readTable.ts'

/** A first line such as "sep=;" is for Excel, which doesn't show it or count it as a row. */
const SEPARATOR_LINE = /^sep=(.)\r?\n/i

export function readCsv(file: SourceFile): Cell[][] {
  const text = decode(file.bytes)
  const [separatorLine = '', separator] = SEPARATOR_LINE.exec(text) ?? []
  const { data, errors } = Papa.parse<string[]>(text.slice(separatorLine.length), {
    delimiter: separator,
    delimitersToGuess: [',', ';', '\t'],
  })
  const badQuote = errors.find(({ type }) => type === 'Quotes')
  if (badQuote?.row !== undefined)
    throw new UnusableFileError(
      `${file.name} is damaged at row ${badQuote.row + 1}: a quotation mark (") isn't closed or is out of place, so it's unclear where the next column starts. Correct it, or export the file again.`,
    )
  return data.map((row) => row.map(toCell))
}

/**
 * CSV files are UTF-8 from GIS, Windows-1252 when saved as plain "CSV" in Excel, and UTF-16 from
 * some other tools.
 */
function decode(bytes: Uint8Array): string {
  const utf16 = utf16Order(bytes)
  if (utf16) return new TextDecoder(utf16).decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return decodeMixed(bytes)
  }
}

/** Known by its byte order mark or, without one, by a heading row where every other byte is 0. */
function utf16Order(bytes: Uint8Array): 'utf-16le' | 'utf-16be' | null {
  const [first, second] = bytes
  if (first === 0xff && second === 0xfe) return 'utf-16le'
  if (first === 0xfe && second === 0xff) return 'utf-16be'
  const start = bytes.subarray(0, 100)
  const zerosAt = (offset: number) => start.filter((byte, index) => index % 2 === offset && byte === 0).length
  const mostly = start.length / 2 - start.length / 10
  if (start.length < 2) return null
  if (zerosAt(1) > mostly && zerosAt(0) === 0) return 'utf-16le'
  if (zerosAt(0) > mostly && zerosAt(1) === 0) return 'utf-16be'
  return null
}

/**
 * Reads each character as UTF-8 where it is valid, and as Windows-1252 where it isn't. So one stray
 * byte doesn't garble every accent in the file. Real Windows-1252 text is almost never valid UTF-8.
 */
function decodeMixed(bytes: Uint8Array): string {
  const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  const windows = new TextDecoder('windows-1252')
  let text = ''
  let index = 0
  while (index < bytes.length) {
    let end = index
    while (end < bytes.length && (bytes[end] ?? 0) < 0x80) end++
    if (end > index) text += windows.decode(bytes.subarray(index, end))
    if (end === bytes.length) break
    const lead = bytes[end] ?? 0
    const length = lead >= 0xf0 ? 4 : lead >= 0xe0 ? 3 : 2
    try {
      text += utf8.decode(bytes.subarray(end, end + length))
      index = end + length
    } catch {
      text += windows.decode(bytes.subarray(end, end + 1))
      index = end + 1
    }
  }
  return text.replace(/^\uFEFF/, '')
}

/** CSV has only text, so numbers are recovered where that changes nothing: 45 but not 007. */
function toCell(text: string): Cell {
  if (text === '') return null
  const number = Number(text)
  return Number.isFinite(number) && String(number) === text ? number : text
}
