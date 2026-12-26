import type { Flagged } from '../pipeline/flags.ts'
import type { Position } from '../pipeline/gridReference.ts'
import type { NoPosition } from '../pipeline/positions.ts'
import { COORDINATE_FIELDS } from './coordinateColumns.ts'
import { isMissing, type Cell, type Table, type TableRow } from './readTable.ts'

/** What the app needs from the tree file, and the headings each field goes by, best first. */
export const TREE_FIELDS = {
  globalId: ['GlobalID'],
  project: ['Project', 'ProjectSite', 'Project Name'],
  treeId: ['Tree ID', 'TreeNo', 'Tree Number', 'Tree Num', 'Tree Ref', 'Tree Reference'],
  objectId: ['OBJECTID'],
  species: ['Tree Species', 'Species'],
  description: ['Tree Description', 'Description'],
  dbh: ['DBH_cm', 'DBH'],
  safetyComment: ['Tree_safety_comment', 'TreeSafetyComments', 'Safety comment'],
  /** The rating typed on the tree itself, which its PRFs may not agree with. */
  ownRating: ['PRA Roost Potential', 'PRA Roost Suitability', 'Indicative Tree PRF', 'Tree PRF'],
  ...COORDINATE_FIELDS,
} satisfies FieldHeadings

/** What the app needs from the PRF file, and the headings each field goes by, best first. */
export const PRF_FIELDS = {
  linkedTreeId: ['GlobalIDLinkSite', 'GlobalIDLinks'],
  /** The PRF's own ID, only for finding rows that are in the file twice. */
  prfGlobalId: ['GlobalID'],
  prfObjectId: ['OBJECTID'],
  featureReference: ['Feature Reference', 'Feature Ref', 'FeatRef'],
  description: ['Feature Description', 'FeatDescription', 'Description'],
  height: ['Feature Height', 'FeatHeight', 'Height'],
  orientation: ['Feature Orientation', 'FeatOrientation', 'Orientation'],
  rating: ['Feature PRF', 'GLTA Roost Suitability'],
  hibernation: ['GLTA Hibernation', 'Hibernation'],
  location: ['GLTA Feature Location', 'GLTAFeatureLoc', 'Feature Location'],
  possibleToClimb: ['GLTA Possible to Climb', 'GLTAPossible2Climb', 'Possible to Climb'],
  evidence: ['GLTA Evidence', 'Evidence'],
  limitations: ['GLTA Limitations', 'Limitations'],
  notes: ['GLTA Notes', 'Notes'],
  dateRecorded: ['Create Date', 'Creation Date', 'Created Date', 'Date Created', 'Date Recorded'],
} satisfies FieldHeadings

/**
 * Fields that are only checked or worked with. All GLTA has no column that they would leave blank,
 * so nothing is said when they aren't found, except about the ones that can be picked by hand.
 */
const FIELDS_WITHOUT_A_COLUMN = [
  ...Object.keys(COORDINATE_FIELDS),
  'ownRating',
  'prfGlobalId',
  'prfObjectId',
  'dateRecorded',
]

/** Of those, the ones to pick by hand, and what they are called on screen. */
const CHECKED_FIELDS: Record<string, string> = {
  ownRating: 'Rating typed on the tree',
  dateRecorded: 'Date recorded',
}

export type FieldHeadings = Record<string, string[]>
type FieldRecord<Fields extends FieldHeadings> = Record<keyof Fields, Cell> &
  Flagged & {
    /** The row's number in the spreadsheet. */
    rowNumber: number
  }

export type Tree = FieldRecord<typeof TREE_FIELDS> & {
  /** Where the tree is, or why that isn't known. Set by `locateTrees`. */
  position?: Position | NoPosition
  /** Set by `proposeTreeIds`. */
  proposedTreeId?: string
  /** Set by `flagDistantTrees` on trees more than 50 km from the middle of the project. */
  farAway?: boolean
}
export type Prf = FieldRecord<typeof PRF_FIELDS>

/** Which column of the file holds each field. A field that isn't in the file is left out. */
export type RecognisedColumns<Fields extends FieldHeadings> = Partial<Record<keyof Fields, number>>

/** Two or more columns of the file that fit the same field but don't hold the same values. */
export interface RivalColumns {
  field: string
  /** Best first. The best one is used unless another is picked by hand. */
  columns: number[]
}

export interface Recognition<Fields extends FieldHeadings> {
  columns: RecognisedColumns<Fields>
  rivals: RivalColumns[]
}

/** Finds the column of each field. An empty column gives way to another that fits the same field. */
export function recogniseColumns<Fields extends FieldHeadings>(
  table: Table,
  fields: Fields,
): Recognition<Fields> {
  const columns: RecognisedColumns<Fields> = {}
  const rivals: RivalColumns[] = []
  for (const field of Object.keys(fields) as (keyof Fields & string)[]) {
    const fitting = fittingColumns(table.headings, fields[field] ?? [])
    const filled = fitting.filter((column) => table.rows.some((row) => valueIn(row, column) !== ''))
    const best = filled[0] ?? fitting[0]
    if (best === undefined) continue
    columns[field] = best
    const differing = filled.filter((column) =>
      table.rows.some((row) => valueIn(row, column) !== valueIn(row, best)),
    )
    if (differing.length > 0) rivals.push({ field, columns: [best, ...differing] })
  }
  return { columns, rivals }
}

function valueIn({ cells }: TableRow, column: number): string {
  const cell = cells[column] ?? null
  return isMissing(cell) ? '' : String(cell).trim()
}

/** Finds the column of each field by its heading alone, whatever is in it. */
export function matchHeadings<Fields extends FieldHeadings>(
  headings: string[],
  fields: Fields,
): RecognisedColumns<Fields> {
  const columns: RecognisedColumns<Fields> = {}
  for (const field of Object.keys(fields) as (keyof Fields & string)[]) {
    const [best] = fittingColumns(headings, fields[field] ?? [])
    if (best !== undefined) columns[field] = best
  }
  return columns
}

/** The columns with any of these headings, in the order of `names`, which is best first. */
function fittingColumns(headings: string[], names: string[]): number[] {
  const inFile = headings.map(comparableHeading)
  return names
    .map(comparableHeading)
    .flatMap((name) => inFile.flatMap((heading, column) => (heading === name ? column : [])))
}

/** What a field is called on screen. */
export function fieldLabel(fields: FieldHeadings, field: string): string {
  return CHECKED_FIELDS[field] ?? fields[field]?.[0] ?? field
}

/** The preferred headings of the fields that All GLTA shows but the file doesn't have. */
export function headingsNotFound<Fields extends FieldHeadings>(
  fields: Fields,
  columns: RecognisedColumns<Fields>,
): string[] {
  return fieldsNotFound(fields, columns).flatMap((field) => fields[field]?.[0] ?? [])
}

/** The fields that aren't in the file and can be picked by hand, except for the coordinates. */
export function fieldsToFind<Fields extends FieldHeadings>(
  fields: Fields,
  columns: RecognisedColumns<Fields>,
): string[] {
  const checked = Object.keys(fields).filter(
    (field) => field in CHECKED_FIELDS && columns[field] === undefined,
  )
  return [...fieldsNotFound(fields, columns), ...checked]
}

/** The fields that All GLTA shows but the file doesn't have. */
function fieldsNotFound<Fields extends FieldHeadings>(
  fields: Fields,
  columns: RecognisedColumns<Fields>,
): string[] {
  return Object.keys(fields).filter(
    (field) => columns[field] === undefined && !FIELDS_WITHOUT_A_COLUMN.includes(field),
  )
}

/** Headings match on their letters and digits alone, so "DBH_cm *" is the same as "dbh cm". */
export function comparableHeading(heading: string): string {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

/** Turns a table's rows into records keyed by field. Fields that aren't in the file are null. */
export function toRecords<Fields extends FieldHeadings>(
  table: Table,
  fields: Fields,
  columns: RecognisedColumns<Fields>,
): FieldRecord<Fields>[] {
  const valueOf = (cells: Cell[], field: string) => {
    const column = columns[field]
    return column === undefined ? null : (cells[column] ?? null)
  }
  return table.rows.map(
    ({ number, cells }) =>
      ({
        ...Object.fromEntries(Object.keys(fields).map((field) => [field, valueOf(cells, field)])),
        rowNumber: number,
        flags: [],
      }) as FieldRecord<Fields>,
  )
}
