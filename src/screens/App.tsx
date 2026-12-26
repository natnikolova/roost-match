import { useEffect, useRef, useState } from 'react'
import type { ColumnChoices, FileKind } from '../reading/columnsToPick.ts'
import type { SourceFile } from '../reading/readTable.ts'
import type { ColumnPicking } from './ColumnPicker.tsx'
import { FilePicker } from './FilePicker.tsx'
import { Problems } from './Problems.tsx'
import { Review } from './Review.tsx'
import { useSurvey } from './useSurvey.ts'

export function App() {
  const [trees, setTrees] = useState<SourceFile | null>(null)
  const [prfs, setPrfs] = useState<SourceFile | null>(null)
  const [selected, setSelected] = useState<ColumnChoices>({})
  const [choices, setChoices] = useState<ColumnChoices>({})
  const result = useSurvey(trees, prfs, choices)

  // The picker goes away while its choices are used, so the keyboard carries on from the result.
  const resultArea = useRef<HTMLDivElement>(null)
  const columnsJustPicked = useRef(false)
  useEffect(() => {
    if (!result || !columnsJustPicked.current) return
    columnsJustPicked.current = false
    resultArea.current?.focus()
  }, [result])

  /** Choices are places in one particular file, so they mean nothing in the file that replaces it. */
  function forgetChoices(file: FileKind) {
    const withoutFile = (all: ColumnChoices) => ({ ...all, [file]: undefined })
    setSelected(withoutFile)
    setChoices(withoutFile)
  }

  const picking: ColumnPicking = {
    selected,
    onSelect: setSelected,
    onUse: () => {
      columnsJustPicked.current = true
      // A copy, so that the result area is always shown afresh, even when nothing was changed.
      setChoices({ ...selected })
    },
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6 text-slate-900">
      <header>
        <h1 className="text-2xl font-semibold">Roost Match</h1>
        <p className="mt-1 text-slate-700">
          Matches surveyed trees to their PRFs. Your files stay on this computer.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <FilePicker
          label="Select tree data"
          file={trees}
          onSelect={(file) => {
            setTrees(file)
            forgetChoices('trees')
          }}
        />
        <FilePicker
          label="Select PRF data"
          file={prfs}
          onSelect={(file) => {
            setPrfs(file)
            forgetChoices('prfs')
          }}
        />
      </div>
      {trees && prfs && !result && <p role="status">Matching…</p>}
      {result && (
        <div ref={resultArea} tabIndex={-1} role="region" aria-label="Result" className="outline-none">
          {result.ok ? (
            <Review survey={result} picking={picking} />
          ) : (
            <Problems survey={result} picking={picking} />
          )}
        </div>
      )}
    </main>
  )
}
