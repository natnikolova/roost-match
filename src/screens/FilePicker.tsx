import { useRef, useState } from 'react'
import type { SourceFile } from '../reading/readTable.ts'

interface Props {
  label: string
  file: SourceFile | null
  onSelect: (file: SourceFile) => void
}

export function FilePicker({ label, file, onSelect }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [unreadable, setUnreadable] = useState<string | null>(null)

  async function select(chosen: File) {
    try {
      const bytes = new Uint8Array(await chosen.arrayBuffer())
      setUnreadable(null)
      onSelect({ name: chosen.name, bytes })
    } catch {
      setUnreadable(`${chosen.name} couldn't be opened. Check it hasn't been moved, and select it again.`)
    }
  }

  return (
    <div className="rounded-lg border border-slate-300 bg-white p-4">
      <button
        type="button"
        className="rounded-md bg-teal-800 px-4 py-2 font-medium text-white hover:bg-teal-700"
        onClick={() => input.current?.click()}
      >
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept=".xlsx,.csv"
        aria-label={label}
        hidden
        onChange={(event) => {
          const chosen = event.target.files?.[0]
          // Cleared so that choosing the same file again, after correcting it, reloads it.
          event.target.value = ''
          if (chosen) void select(chosen)
        }}
      />
      <p className="mt-2 text-sm break-all text-slate-700" aria-live="polite">
        {file ? `Loaded: ${file.name}` : 'No file selected (.xlsx or .csv)'}
      </p>
      {unreadable && (
        <p className="mt-2 text-sm text-red-800" role="alert">
          {unreadable}
        </p>
      )}
    </div>
  )
}
