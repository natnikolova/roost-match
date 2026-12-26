import { useState } from 'react'
import type { SourceFile } from '../reading/readTable.ts'
import { ErrorList } from './ErrorList.tsx'
import { FilePicker } from './FilePicker.tsx'
import { Review } from './Review.tsx'
import { useSurvey } from './useSurvey.ts'

export function App() {
  const [trees, setTrees] = useState<SourceFile | null>(null)
  const [prfs, setPrfs] = useState<SourceFile | null>(null)
  const result = useSurvey(trees, prfs)

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6 text-slate-900">
      <header>
        <h1 className="text-2xl font-semibold">Roost Match</h1>
        <p className="mt-1 text-slate-700">
          Matches surveyed trees to their PRFs. Your files stay on this computer.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <FilePicker label="Select tree data" file={trees} onSelect={setTrees} />
        <FilePicker label="Select PRF data" file={prfs} onSelect={setPrfs} />
      </div>
      {trees && prfs && !result && <p role="status">Matching…</p>}
      {result && (result.ok ? <Review survey={result} /> : <ErrorList errors={result.errors} />)}
    </main>
  )
}
