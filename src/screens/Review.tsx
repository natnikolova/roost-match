import type { FinishedSurvey } from '../processSurvey.ts'
import { DownloadButton } from './DownloadButton.tsx'
import { PreviewTable } from './PreviewTable.tsx'
import { Totals } from './Totals.tsx'

export function Review({ survey }: { survey: FinishedSurvey }) {
  const { rows, totals, columnsNotFound } = survey
  return (
    <section className="space-y-4">
      <Totals totals={totals} rowCount={rows.length} />
      {columnsNotFound.length > 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          Columns not found in your files, so left blank: {columnsNotFound.join(', ')}.
        </p>
      )}
      {rows.length > 0 ? (
        <>
          <DownloadButton rows={rows} />
          <PreviewTable rows={rows} />
        </>
      ) : (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          No PRF matches any tree, so there is nothing to download. Check that both files are from
          the same project and in the right boxes.
        </p>
      )}
    </section>
  )
}
