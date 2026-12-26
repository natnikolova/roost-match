import { useState } from 'react'
import { canChooseFolder, chooseFolder } from '../output/chooseFolder.ts'
import { download } from '../output/download.ts'
import { makeFile, type Format } from '../output/makeFile.ts'
import { saveToFolder, type OutputFolder } from '../output/saveToFolder.ts'
import type { OutputRow } from '../pipeline/outputRows.ts'
import { StepHeading } from './Step.tsx'

const FORMATS: [Format, string][] = [
  ['xlsx', 'Excel (.xlsx)'],
  ['csv', 'CSV (.csv)'],
]

/** Where the file goes and what kind it is. */
export interface OutputChoices {
  folder: OutputFolder | null
  format: Format
}

interface Props {
  rows: OutputRow[]
  output: OutputChoices
  onOutputChange: (output: OutputChoices) => void
  /** Called each time a file has been saved or handed to the browser to download. */
  onSaved: () => void
}

interface Saved {
  title: string
  fileName: string
  where: string
}

export function SaveControls({ rows, output, onOutputChange, onSaved }: Props) {
  const { folder, format } = output
  const [saved, setSaved] = useState<Saved | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // What was said about the last survey's file isn't true of this one's.
  const [rowsBefore, setRowsBefore] = useState(rows)
  if (rows !== rowsBefore) {
    setRowsBefore(rows)
    setSaved(null)
    setProblem(null)
  }

  /** Saves one file at a time. `action` gives what to say when it worked, or throws. */
  async function run(action: () => Promise<Saved>, whenItFails: string) {
    setBusy(true)
    setSaved(null)
    setProblem(null)
    try {
      setSaved(await action())
      onSaved()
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
    if (chosen) onOutputChange({ ...output, folder: chosen })
    else
      setProblem(
        'No new folder was selected. If your browser or company blocks saving to folders, use Download instead.',
      )
  }

  const save = (to: OutputFolder) =>
    run(
      async () => ({
        title: 'Saved',
        fileName: await saveToFolder(to, await makeFile(rows, format, new Date())),
        where: `In the folder ${to.name}`,
      }),
      `The file couldn't be saved to ${to.name}. The folder may have been moved, or your browser or company may block saving to it. Select another folder, or use Download instead.`,
    )

  const downloadFile = () =>
    run(async () => {
      const file = await makeFile(rows, format, new Date())
      download(file)
      return { title: 'Downloaded', fileName: file.name, where: 'Look in your browser’s downloads' }
    }, "The file couldn't be made. Please try again.")

  return (
    <section
      id="save"
      tabIndex={-1}
      aria-labelledby="step-4"
      className="paper relative min-h-0 overflow-y-auto px-4 pt-4 pb-5 outline-none"
    >
      <StepHeading number={4} title="Save" />
      {canChooseFolder() ? (
        <div className="mt-3">
          <Button look={folder ? '' : 'button-main'} disabled={busy} onClick={selectFolder}>
            Select output folder
          </Button>
          <p className="mt-2 text-sm text-ink-soft" aria-live="polite">
            {folder ? (
              <>
                Output folder: <strong className="font-semibold break-all text-ink">{folder.name}</strong>
              </>
            ) : (
              'No folder selected'
            )}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-soft">
          This browser can't save straight to a folder, so download the file instead. Chrome and Edge
          on a computer can do both.
        </p>
      )}
      <fieldset className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-rule pt-3">
        <legend className="sr-only">Format</legend>
        {FORMATS.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input
              type="radio"
              name="format"
              className="size-4 accent-moss"
              checked={format === value}
              disabled={busy}
              onChange={() => onOutputChange({ ...output, format: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {format === 'csv' && (
        <p className="mt-2 text-sm text-ink-soft">
          Excel may show text such as 2-3 as a date when it opens a CSV, and notes that start with
          =, +, - or @ get an apostrophe in front. Choose Excel to avoid both.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {folder && (
          <Button look="button-main" disabled={busy} onClick={() => save(folder)}>
            Save to folder
          </Button>
        )}
        <Button look={canChooseFolder() ? '' : 'button-main'} disabled={busy} onClick={downloadFile}>
          Download
        </Button>
      </div>
      <div role="status">
        {saved && (
          <div className="saved-note mt-4 flex gap-3 rounded-sm bg-leaf p-3">
            <svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true">
              <path d="M12 0C19 1 24 6 24 12.5S18 24 11.5 24 0 18.5 0 12 5-1 12 0Z" fill="var(--color-moss)" />
              <path d="M6 12.5 10.5 17 18.5 7.5" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="min-w-0 text-sm">
              <p className="font-display text-2xl leading-none font-bold">{saved.title}</p>
              <p className="mt-1 font-semibold break-words">{saved.fileName}</p>
              <p className="break-words">{saved.where}</p>
            </div>
          </div>
        )}
      </div>
      {problem && (
        <p role="alert" className="mt-4 rounded-sm bg-berry-paper p-3 text-sm break-words text-berry">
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
    <button type="button" className={`button ${look}`} disabled={disabled} onClick={() => void onClick()}>
      {children}
    </button>
  )
}
