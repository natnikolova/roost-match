import { TreePlot } from '../plot/TreePlot.tsx'
import type { FinishedSurvey } from '../processSurvey.ts'
import { FlagSummary } from './FlagSummary.tsx'
import { Notices } from './Notices.tsx'
import { PreviewTable } from './PreviewTable.tsx'
import { SaveControls } from './SaveControls.tsx'
import { Totals } from './Totals.tsx'

export function Review({ survey }: { survey: FinishedSurvey }) {
  const { rows, trees, totals, flagGroups, notices, columnsNotFound } = survey
  return (
    <section className="space-y-4">
      <Totals totals={totals} rowCount={rows.length} />
      <Notices notices={notices} />
      {columnsNotFound.length > 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          Columns not found in your files, so nothing was read for them: {columnsNotFound.join(', ')}.
        </p>
      )}
      {rows.length > 0 ? (
        <>
          <FlagSummary groups={flagGroups} />
          <TreePlot trees={trees} />
          <SaveControls rows={rows} />
          <PreviewTable rows={rows} />
        </>
      ) : (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          The tree file has headings but no trees, so there is nothing to download. Check it is the
          right file, or export it again.
        </p>
      )}
    </section>
  )
}
