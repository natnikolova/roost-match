import { useState } from 'react'
import { canChooseFolder, chooseFolder } from '../output/chooseFolder.ts'
import { download } from '../output/download.ts'
import { makeFile, type Format } from '../output/makeFile.ts'
import { saveToFolder, type OutputFolder } from '../output/saveToFolder.ts'
import type { OutputRow } from '../pipeline/outputRows.ts'

const FORMATS: [Format, string][] = [
  ['xlsx', 'Excel (.xlsx)'],
  ['csv', 'CSV (.csv)'],
]

const PRIMARY = 'bg-teal-800 text-white hover:bg-teal-700'
const SECONDARY = 'border border-teal-800 bg-white text-teal-900 hover:bg-teal-50'

export function SaveControls({ rows }: { rows: OutputRow[] }) {
  const [folder, setFolder] = useState<OutputFolder | null>(null)
  const [format, setFormat] = useState<Format>('xlsx')
  const [saved, setSaved] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  /** Runs one action at a time. It gives what to say when it worked, or throws. */
  async function run(action: () => Promise<string | null>, whenItFails: string) {
    setBusy(true)
    setSaved(null)
    setProblem(null)
    try {
      setSaved(await action())
    } catch (error) {
      console.error(error)
      setProblem(whenItFails)
    } finally {
      setBusy(false)
    }
  }

  async function selectFolder() {
    setSaved(null)
    setProblem(null)
    const chosen = await chooseFolder()
    if (chosen) setFolder(chosen)
    else
      setProblem(
        'No new folder was selected. If your browser or company blocks saving to folders, use Download instead.',
      )
  }

  const save = (to: OutputFolder) =>
    run(
      async () => `Saved to ${to.name}: ${await saveToFolder(to, await makeFile(rows, format, new Date()))}`,
      `The file couldn't be saved to ${to.name}. The folder may have been moved, or your browser or company may block saving to it. Select another folder, or use Download instead.`,
    )

  const downloadFile = () =>
    run(async () => {
      download(await makeFile(rows, format, new Date()))
      return null
    }, "The file couldn't be made. Please try again.")

  return (
    <section aria-label="Save All GLTA" className="space-y-4 rounded-lg border border-slate-300 bg-white p-4">
      {canChooseFolder() ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button look={folder ? SECONDARY : PRIMARY} disabled={busy} onClick={selectFolder}>
            Select output folder
          </Button>
          <p className="text-sm break-all text-slate-700" aria-live="polite">
            {folder ? `Output folder: ${folder.name}` : 'No folder selected'}
          </p>
        </div>
      ) : (
        <p className="text-sm text-slate-700">
          This browser can't save straight to a folder, so download the file instead. Chrome and Edge
          on a computer can do both.
        </p>
      )}
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-1 text-sm text-slate-700">Format</legend>
        {FORMATS.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input
              type="radio"
              name="format"
              className="accent-teal-800"
              checked={format === value}
              disabled={busy}
              onChange={() => setFormat(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-3">
        {folder && (
          <Button look={PRIMARY} disabled={busy} onClick={() => save(folder)}>
            Save to folder
          </Button>
        )}
        <Button look={SECONDARY} disabled={busy} onClick={downloadFile}>
          Download
        </Button>
      </div>
      <p role="status" className="text-sm break-words text-teal-900 empty:hidden">
        {saved}
      </p>
      {problem && (
        <p role="alert" className="text-sm break-words text-red-800">
          {problem}
        </p>
      )}
    </section>
  )
}

interface ButtonProps {
  look: string
  disabled: boolean
  onClick: () => Promise<void>
  children: string
}

function Button({ look, disabled, onClick, children }: ButtonProps) {
  return (
    <button
      type="button"
      className={`rounded-md px-4 py-2 font-medium disabled:opacity-60 ${look}`}
      disabled={disabled}
      onClick={() => void onClick()}
    >
      {children}
    </button>
  )
}
