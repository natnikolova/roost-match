import type { Cell } from '../reading/readTable.ts'

/** Reads a date as a number that sorts in date order, or gives null if it can't be read. */
export type DateReader = (cell: Cell) => number | null

const ZONE = String.raw`(?:Z|(?:UTC|GMT|BST)?(?:[+-]\d\d(?::?\d\d)?)?)`
const TIME = String.raw`(?:,?[T ]\s*(\d\d?):(\d\d)(?::(\d\d))?(?:\.\d+)?\s*([AP]M)?\s*(${ZONE})(?:\s*\(.*\))?)?`
const WEEKDAY = String.raw`(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+)?`
const DAY = String.raw`(\d\d?)(?:st|nd|rd|th)?`
const YEAR = String.raw`(\d{4}|\d\d)`
/** 2026-03-02, 2026-03-02 14:05:09, 2026-03-02T14:05:09.000Z or 2026-03-02T14:05:09+01:00. */
const YEAR_FIRST = new RegExp(String.raw`^(\d{4})[/.-](\d\d?)[/.-](\d\d?)${TIME}$`, 'i')
/** 02/03/2026, 02/03/26, 02/03/2026 14:05 or 3/2/2026 2:05:09 PM. */
const YEAR_LAST = new RegExp(String.raw`^(\d\d?)[/.-](\d\d?)[/.-]${YEAR}${TIME}$`, 'i')
/** 02-Mar-2026, 2nd March 2026 or Mon, 02 Mar 2026 14:05:09 GMT. */
const DAY_THEN_NAME = new RegExp(
  String.raw`^${WEEKDAY}${DAY}[\s/.,-]*([a-z]{3,9})\.?[\s/.,-]*${YEAR}${TIME}$`,
  'i',
)
/** Mar 2, 2026 or Mon Mar 02 2026 14:05:09 GMT+0000 (Greenwich Mean Time). */
const NAME_THEN_DAY = new RegExp(
  String.raw`^${WEEKDAY}([a-z]{3,9})\.?[\s/.-]*${DAY}[\s/.,-]+${YEAR}${TIME}$`,
  'i',
)
const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]

/**
 * Makes one reader for all the dates of a file, because 02/03/2026 alone doesn't say whether the
 * day or the month comes first. It's the order that suits more of the dates. If both suit equally,
 * it's month first where times have AM or PM, as American exports do, and otherwise day first.
 */
export function dateReaderFor(dates: Cell[]): DateReader {
  const readable = (read: DateReader) => dates.filter((date) => read(date) !== null).length
  const monthFirst = readable(readMonthFirst) - readable(readDayFirst)
  if (monthFirst !== 0) return monthFirst > 0 ? readMonthFirst : readDayFirst
  return dates.some((date) => YEAR_LAST.exec(toText(date))?.[7]) ? readMonthFirst : readDayFirst
}

function readDayFirst(cell: Cell): number | null {
  const [, day, month, year, ...time] = YEAR_LAST.exec(toText(cell)) ?? []
  return year === undefined ? readUnambiguous(cell) : toNumber(year, Number(month), day, time)
}

function readMonthFirst(cell: Cell): number | null {
  const [, month, day, year, ...time] = YEAR_LAST.exec(toText(cell)) ?? []
  return year === undefined ? readUnambiguous(cell) : toNumber(year, Number(month), day, time)
}

/** Whether text is a date, also when it's only a day and a month: 02-Mar, or Mar-26 for a year. */
export function isDate(cell: Cell): boolean {
  if (typeof cell !== 'string' || /^\d+(\.\d+)?$/.test(cell.trim())) return false
  const [, before, after] = /^(?:\d\d?[\s-])?([a-z]{3,9})$|^([a-z]{3,9})[\s-]\d\d?$/i.exec(cell.trim()) ?? []
  const dayAndMonth = /\d/.test(cell) && monthNamed(before ?? after ?? '-') > 0
  return dayAndMonth || readDayFirst(cell) !== null || readMonthFirst(cell) !== null
}

/** Reads the dates that only have one meaning. */
function readUnambiguous(cell: Cell): number | null {
  const text = toText(cell)
  const yearFirst = YEAR_FIRST.exec(text)
  if (yearFirst) {
    const [, year, month, day, ...time] = yearFirst
    return toNumber(year, Number(month), day, time)
  }
  const dayThenName = DAY_THEN_NAME.exec(text)
  if (dayThenName) {
    const [, day, name, year, ...time] = dayThenName
    return toNumber(year, monthNamed(name), day, time)
  }
  const nameThenDay = NAME_THEN_DAY.exec(text)
  if (nameThenDay) {
    const [, name, day, year, ...time] = nameThenDay
    return toNumber(year, monthNamed(name), day, time)
  }
  return readSerialNumber(text)
}

/** Excel counts days from 1900, and shows that number when a date loses its format. */
function readSerialNumber(text: string): number | null {
  if (!/^\d{5}(\.\d+)?$/.test(text)) return null
  const [year2000, year2100, year1970] = [36526, 73051, 25569]
  const days = Number(text)
  return days >= year2000 && days < year2100 ? (days - year1970) * 86_400_000 : null
}

function toText(cell: Cell): string {
  return String(cell ?? '').trim()
}

type Part = string | undefined

/** 1 for Jan, Sept is 9, and 0 for anything that isn't a month. */
function monthNamed(name: Part): number {
  return MONTHS.findIndex((month) => month.startsWith((name ?? '').toLowerCase())) + 1
}

function toNumber(
  yearText: Part,
  month: number,
  day: Part,
  [hours, minutes, seconds, half, zone]: Part[],
): number | null {
  const century = yearText?.length === 2 ? (Number(yearText) < 70 ? 2000 : 1900) : 0
  const date = new Date(Date.UTC(century + Number(yearText), month - 1, Number(day)))
  const exists = date.getUTCMonth() === month - 1 && date.getUTCDate() === Number(day)
  if (!exists) return null
  // On a 12-hour clock, 12 comes before 1.
  const afternoon = half?.toUpperCase() === 'PM' ? 12 : 0
  const hour = half ? (Number(hours) % 12) + afternoon : Number(hours ?? 0)
  return date.setUTCHours(hour, Number(minutes ?? 0) - minutesAhead(zone), Number(seconds ?? 0))
}

/** How far a time zone is ahead of UTC: 60 for +01:00. Times without one are taken as UTC. */
function minutesAhead(zone: Part): number {
  const [, sign, hours, minutes] = /([+-])(\d\d):?(\d\d)?$/.exec(zone ?? '') ?? []
  if (sign === undefined) return /^BST$/i.test(zone ?? '') ? 60 : 0
  return (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes ?? 0))
}
