import Papa from 'papaparse'
import type { Cell } from './readTable.ts'

export function readCsv(bytes: Uint8Array): Cell[][] {
  const { data } = Papa.parse<string[]>(decode(bytes), { delimitersToGuess: [',', ';', '\t'] })
  return data.map((row) => row.map(toCell))
}

/** CSV files are UTF-8 from GIS, but Windows-1252 when saved as plain "CSV" in Excel. */
function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** CSV has only text, so numbers are recovered where that changes nothing: 45 but not 007. */
function toCell(text: string): Cell {
  if (text === '') return null
  const number = Number(text)
  return Number.isFinite(number) && String(number) === text ? number : text
}
