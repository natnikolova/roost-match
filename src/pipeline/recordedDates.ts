import type { Cell } from '../reading/readTable.ts'

/** Reads a date as a number that sorts in date order, or gives null if it can't be read. */
export type DateReader = (cell: Cell) => number | null

const TIME = String.raw`(?:,?[T ]\s*(\d\d?):(\d\d)(?::(\d\d))?(?:\.\d+)?\s*(AM|PM|Z)?)?`
/** 2026-03-02, 2026-03-02 14:05:09 or 2026-03-02T14:05:09.000Z. */
const YEAR_FIRST = new RegExp(String.raw`^(\d{4})-(\d\d?)-(\d\d?)${TIME}$`, 'i')
/** 02/03/2026, 02/03/2026 14:05 or 3/2/2026 2:05:09 PM. */
const YEAR_LAST = new RegExp(String.raw`^(\d\d?)[/.-](\d\d?)[/.-](\d{4})${TIME}$`, 'i')

/**
 * Makes one reader for all the dates of a file, because 02/03/2026 alone doesn't say whether the
 * day or the month comes first. It's the order that suits more of the dates, or else day first.
 */
export function dateReaderFor(dates: Cell[]): DateReader {
  const readable = (read: DateReader) => dates.filter((date) => read(date) !== null).length
  return readable(readMonthFirst) > readable(readDayFirst) ? readMonthFirst : readDayFirst
}

function readDayFirst(cell: Cell): number | null {
  const [, day, month, year, ...time] = YEAR_LAST.exec(toText(cell)) ?? []
  return year === undefined ? readYearFirst(cell) : toNumber(year, month, day, time)
}

function readMonthFirst(cell: Cell): number | null {
  const [, month, day, year, ...time] = YEAR_LAST.exec(toText(cell)) ?? []
  return year === undefined ? readYearFirst(cell) : toNumber(year, month, day, time)
}

function readYearFirst(cell: Cell): number | null {
  const [, year, month, day, ...time] = YEAR_FIRST.exec(toText(cell)) ?? []
  return year === undefined ? null : toNumber(year, month, day, time)
}

function toText(cell: Cell): string {
  return String(cell ?? '').trim()
}

type Part = string | undefined

function toNumber(year: Part, month: Part, day: Part, [hours, minutes, seconds, half]: Part[]) {
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  const exists = date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day)
  if (!exists) return null
  // On a 12-hour clock, 12 comes before 1.
  const afternoon = half?.toUpperCase() === 'PM' ? 12 : 0
  const hour = /[AP]M/i.test(half ?? '') ? (Number(hours) % 12) + afternoon : Number(hours ?? 0)
  return date.setUTCHours(hour, Number(minutes ?? 0), Number(seconds ?? 0))
}
