import { listOf } from '../wording.ts'
import {
  comparableHeading,
  fieldLabel,
  fieldsNotFound,
  PRF_FIELDS,
  TREE_FIELDS,
  type FieldHeadings,
  type Recognition,
  type RecognisedColumns,
  type RivalColumns,
} from './fields.ts'
import { columnLetters, columnName, isMissing, type Table } from './readTable.ts'

export type FileKind = 'trees' | 'prfs'

/** Columns that the user picked by hand, by their place in the file, counting from 0. */
export interface ColumnChoices {
  trees?: RecognisedColumns<typeof TREE_FIELDS>
  prfs?: RecognisedColumns<typeof PRF_FIELDS>
}

/** What can be picked by hand in one file, because no column fits a field, or several do. */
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
  /** The column used unless another is picked, where several fit the field. */
  using?: number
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
  recognition: Recognition<typeof TREE_FIELDS>,
  pairRecognised: boolean,
): ColumnsToPick {
  const [needed, optional] = fieldsToPick(TREE_FIELDS, recognition, 'globalId')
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
  recognition: Recognition<typeof PRF_FIELDS>,
): ColumnsToPick {
  return {
    file: 'prfs',
    fields: fieldsToPick(PRF_FIELDS, recognition, 'linkedTreeId').flat(),
    columns: offeredColumns(table),
  }
}

/** The fields with no column that fits, or with several: the needed one, then the others. */
function fieldsToPick<Fields extends FieldHeadings>(
  fields: Fields,
  { columns, rivals }: Recognition<Fields>,
  needed: keyof Fields & string,
): [FieldToPick[], FieldToPick[]] {
  const using = new Map(rivals.map(({ field, columns: [best] }) => [field, best]))
  const toPick = [...fieldsNotFound(fields, columns), ...using.keys()].map((field) => ({
    field,
    label: fieldLabel(fields, field),
    required: field === needed,
    ...(using.has(field) && { using: using.get(field) }),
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

/** Says which column is used where several fit a field, unless one of them was picked by hand. */
export function describeRivals(
  table: Table,
  fields: FieldHeadings,
  rivals: RivalColumns[],
  picked: Partial<Record<string, number>> = {},
): string[] {
  return rivals
    .filter(({ field }) => picked[field] === undefined)
    .map(({ field, columns }) => {
      const headings = columns.map((column) => comparableHeading(table.headings[column] ?? ''))
      const sameHeading = new Set(headings).size < headings.length
      const names = columns.map(
        (column) =>
          columnName(table, column) + (sameHeading ? ` (column ${columnLetters(column)})` : ''),
      )
      const others = names.length === 2 ? 'the other column' : 'another column'
      return `${table.name} has ${names.length} columns that fit ${fieldLabel(fields, field)}, with different values: ${listOf(names)}. ${names[0]} is used. If that is wrong, choose ${others}.`
    })
}
