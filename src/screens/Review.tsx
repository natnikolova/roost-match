import { TreePlot } from '../plot/TreePlot.tsx'
import type { FinishedSurvey } from '../processSurvey.ts'
import { ColumnPicker, type ColumnPicking } from './ColumnPicker.tsx'
import { FlagSummary } from './FlagSummary.tsx'
import { Notices } from './Notices.tsx'
import { PreviewTable } from './PreviewTable.tsx'
import { SaveControls } from './SaveControls.tsx'
import { Totals } from './Totals.tsx'

export function Review({ survey, picking }: { survey: FinishedSurvey; picking: ColumnPicking }) {
  const { rows, trees, totals, flagGroups, notices, columnsNotFound, columnsToPick } = survey
  return (
    <section className="space-y-4">
      <Totals totals={totals} rowCount={rows.length} />
      <Notices notices={notices} />
      {columnsToPick.length > 0 && (
        <ColumnPicker title="Columns not recognised" columnsToPick={columnsToPick} {...picking}>
          {columnsNotFound.length > 0 && (
            <p className="mt-1">Nothing was read for: {columnsNotFound.join(', ')}.</p>
          )}
          <p className="mt-1 text-sm">
            If a column is in your file under another heading, choose it here. Otherwise leave it
            blank. Each column is listed with a few of its values.
          </p>
        </ColumnPicker>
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
