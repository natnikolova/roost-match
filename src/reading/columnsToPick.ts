import {
  comparableHeading,
  fieldsNotFound,
  PRF_FIELDS,
  TREE_FIELDS,
  type FieldHeadings,
  type RecognisedColumns,
} from './fields.ts'
import { columnName, isMissing, type Table } from './readTable.ts'

export type FileKind = 'trees' | 'prfs'

/** Columns that the user picked by hand, by their place in the file, counting from 0. */
export interface ColumnChoices {
  trees?: RecognisedColumns<typeof TREE_FIELDS>
  prfs?: RecognisedColumns<typeof PRF_FIELDS>
}

/** What can be picked by hand in one file, because some of its columns weren't recognised. */
export interface ColumnsToPick {
  file: FileKind
  fields: FieldToPick[]
  /** The file's columns, to pick from. */
  columns: OfferedColumn[]
}

export interface FieldToPick {
  field: string
  /** What the field is called on screen. */
  label: string
  /** Whether nothing can be exported without it. Any other field is left blank. */
  required: boolean
}

export interface OfferedColumn {
  /** Its place in the file, counting from 0. Headings can be blank or repeated, so they can't tell columns apart. */
  column: number
  name: string
  /** The first few different values, in full. None if the column is empty. */
  samples: string[]
}

/** Picked together, when the file has no pair of coordinate columns. */
const COORDINATES_TO_PICK: FieldToPick[] = [
  { field: 'easting', label: 'Easting (X)', required: true },
  { field: 'northing', label: 'Northing (Y)', required: true },
]

const SAMPLES = 3

export function treeColumnsToPick(
  table: Table,
  recognised: RecognisedColumns<typeof TREE_FIELDS>,
  pairRecognised: boolean,
): ColumnsToPick {
  const [needed, optional] = fieldsToPick(TREE_FIELDS, recognised, 'globalId')
  // The tree file's own GlobalIDLinkSite links to something else, so it is never right for a tree.
  const linkHeadings = PRF_FIELDS.linkedTreeId.map(comparableHeading)
  return {
    file: 'trees',
    fields: [...needed, ...(pairRecognised ? [] : COORDINATES_TO_PICK), ...optional],
    columns: offeredColumns(table).filter(
      ({ column }) => !linkHeadings.includes(comparableHeading(table.headings[column] ?? '')),
    ),
  }
}

export function prfColumnsToPick(
  table: Table,
  recognised: RecognisedColumns<typeof PRF_FIELDS>,
): ColumnsToPick {
  return {
    file: 'prfs',
    fields: fieldsToPick(PRF_FIELDS, recognised, 'linkedTreeId').flat(),
    columns: offeredColumns(table),
  }
}

/** The fields that aren't in the file under any known heading: the needed one, then the others. */
function fieldsToPick<Fields extends FieldHeadings>(
  fields: Fields,
  recognised: RecognisedColumns<Fields>,
  needed: keyof Fields & string,
): [FieldToPick[], FieldToPick[]] {
  const toPick = fieldsNotFound(fields, recognised).map((field) => ({
    field,
    label: fields[field]?.[0] ?? field,
    required: field === needed,
  }))
  return [toPick.filter(({ required }) => required), toPick.filter(({ required }) => !required)]
}

/** Every column that has a heading or a value. */
function offeredColumns(table: Table): OfferedColumn[] {
  return table.headings
    .map((_, column) => ({
      column,
      name: columnName(table, column),
      samples: sampleValues(table, column),
    }))
    .filter(({ column, samples }) => table.headings[column]?.trim() || samples.length > 0)
}

function sampleValues(table: Table, column: number): string[] {
  const values = new Set<string>()
  for (const { cells } of table.rows) {
    const cell = cells[column] ?? null
    if (!isMissing(cell)) values.add(String(cell).trim())
    if (values.size === SAMPLES) break
  }
  return [...values]
}
