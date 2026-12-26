import type { ReactNode } from 'react'
import type {
  ColumnChoices,
  ColumnsToPick,
  FieldToPick,
  FileKind,
  OfferedColumn,
} from '../reading/columnsToPick.ts'

export interface ColumnPicking {
  /** What is selected on screen, whether or not it has been used yet. */
  selected: ColumnChoices
  onSelect: (selected: ColumnChoices) => void
  /** Processes the files again with what is selected. */
  onUse: () => void
}

interface Props extends ColumnPicking {
  columnsToPick: ColumnsToPick[]
  title: string
  children: ReactNode
}

const FILES: Record<FileKind, string> = { trees: 'Tree data', prfs: 'PRF data' }

/** Lets the user say which columns of their files hold the fields that weren't recognised. */
export function ColumnPicker({ columnsToPick, title, children, selected, onSelect, onUse }: Props) {
  return (
    <form
      aria-label={title}
      className="space-y-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950"
      onSubmit={(event) => {
        event.preventDefault()
        onUse()
      }}
    >
      <div>
        <h2 className="font-semibold">{title}</h2>
        {children}
      </div>
      {columnsToPick.map(({ file, fields, columns }) => (
        <fieldset key={file}>
          <legend className="font-medium">{FILES[file]}</legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <ColumnSelect
                key={field.field}
                field={field}
                columns={columns}
                selected={(selected[file] as Record<string, number | undefined>)?.[field.field]}
                onSelect={(column) =>
                  onSelect({ ...selected, [file]: { ...selected[file], [field.field]: column } })
                }
              />
            ))}
          </div>
        </fieldset>
      ))}
      <button
        type="submit"
        className="rounded-md bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-700"
      >
        Use these columns
      </button>
    </form>
  )
}

interface ColumnSelectProps {
  field: FieldToPick
  columns: OfferedColumn[]
  selected: number | undefined
  onSelect: (column: number | undefined) => void
}

function ColumnSelect({ field, columns, selected, onSelect }: ColumnSelectProps) {
  return (
    // Easting starts a line, so that Northing is always beside it.
    <label className={`block min-w-0 ${field.field === 'easting' ? 'sm:col-start-1' : ''}`}>
      <span className="text-sm">{field.label}</span>
      <select
        className="mt-1 block w-full rounded-md border border-slate-400 bg-white px-2 py-2 text-slate-900"
        value={selected ?? field.using ?? ''}
        onChange={({ target }) => onSelect(target.value === '' ? undefined : Number(target.value))}
      >
        {field.using === undefined && (
          <option value="">{field.required ? 'Choose a column' : 'Leave blank'}</option>
        )}
        {columns.map(({ column, name, samples }) => (
          <option key={column} value={column}>
            {name} {samples.length > 0 ? `– ${samples.map(shorten).join(', ')}` : '(empty)'}
          </option>
        ))}
      </select>
    </label>
  )
}

const LONGEST_SAMPLE = 24

function shorten(sample: string): string {
  const characters = [...sample.replace(/\s+/g, ' ')]
  return characters.length > LONGEST_SAMPLE
    ? `${characters.slice(0, LONGEST_SAMPLE - 1).join('').trimEnd()}…`
    : characters.join('')
}
