import type { OutputRow } from '../pipeline/outputRows.ts'
import { isExcelError, isMissing } from '../reading/readTable.ts'

/** All GLTA - <Project> - <date>, without an extension. */
export function fileName(rows: OutputRow[], date: Date): string {
  const project = projectName(rows)
  return ['All GLTA', ...(project === null ? [] : [project]), isoDate(date)].join(' - ')
}

/** Excel can't open a file whose whole path is over 218 characters. */
const LONGEST_PROJECT = 80

/** Null when no row names a project. */
function projectName(rows: OutputRow[]): string | null {
  const names = rows
    .filter(({ Project }) => !isMissing(Project) && !isExcelError(Project))
    .map(({ Project }) => allowedInFileName(String(Project)))
    .filter((name) => name !== '')
  if (new Set(names.map((name) => name.toLowerCase())).size > 1) return 'Several projects'
  const [name] = names
  return name === undefined ? null : [...name].slice(0, LONGEST_PROJECT).join('').trim()
}

/** Windows forbids most of these, and Excel can't open a workbook with [ or ] in its name. */
function allowedInFileName(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[<>:"/\\|?*[\]\p{C}]/gu, '')
    .replace(/ +/g, ' ')
    .trim()
}

/** The date on the user's own clock, written so that files sort by date. */
function isoDate(date: Date): string {
  const twoDigits = (number: number) => String(number).padStart(2, '0')
  return [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join('-')
}
