import { useRef, useState } from 'react'
import type { SourceFile } from '../reading/readTable.ts'

interface Props {
  label: string
  file: SourceFile | null
  onSelect: (file: SourceFile) => void
  onRemove: () => void
}

export function FilePicker({ label, file, onSelect, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const selectButton = useRef<HTMLButtonElement>(null)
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

  function remove() {
    setUnreadable(null)
    onRemove()
    // The cross goes away with the file, so the keyboard carries on from here.
    selectButton.current?.focus()
  }

  return (
    <div className="label">
      <button
        ref={selectButton}
        type="button"
        className={`button ${file ? '' : 'button-main'}`}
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
      <div className="mt-2.5 flex items-start gap-1.5">
        <p className="text-ink-soft" aria-live="polite">
          {file ? (
            <>
              Loaded: <strong className="font-semibold break-all text-ink">{file.name}</strong>
            </>
          ) : (
            'No file selected (.xlsx or .csv)'
          )}
        </p>
        {file && (
          <button
            type="button"
            className="remove-file"
            aria-label={`Remove ${file.name}`}
            title="Remove this file"
            onClick={remove}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 2 10 10M10 2 2 10" />
            </svg>
          </button>
        )}
      </div>
      {unreadable && (
        <p className="mt-2 font-medium text-berry" role="alert">
          {unreadable}
        </p>
      )}
    </div>
  )
}
