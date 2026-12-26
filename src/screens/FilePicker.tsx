import { useRef, useState } from 'react'
import type { SourceFile } from '../reading/readTable.ts'

interface Props {
  label: string
  file: SourceFile | null
  /** The button has been pressed, whether or not a file is then chosen. */
  onPress: () => void
  onSelect: (file: SourceFile) => void
}

export function FilePicker({ label, file, onPress, onSelect }: Props) {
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
    <div className="label">
      <button
        type="button"
        className={`button ${file ? '' : 'button-main'}`}
        onClick={() => {
          onPress()
          input.current?.click()
        }}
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
      <p className="mt-2.5 text-ink-soft" aria-live="polite">
        {file ? (
          <>
            Loaded: <strong className="font-semibold break-all text-ink">{file.name}</strong>
          </>
        ) : (
          'No file selected (.xlsx or .csv)'
        )}
      </p>
      {unreadable && (
        <p className="mt-2 font-medium text-berry" role="alert">
          {unreadable}
        </p>
      )}
    </div>
  )
}
