import { TreePlot } from '../plot/TreePlot.tsx'
import type { FinishedSurvey } from '../processSurvey.ts'
import { ColumnPicker, type ColumnPicking } from './ColumnPicker.tsx'
import { FlagSummary } from './FlagSummary.tsx'
import { Notices } from './Notices.tsx'
import { PreviewTable } from './PreviewTable.tsx'
import { Step } from './Step.tsx'
import { Totals } from './Totals.tsx'

export function Review({ survey, picking }: { survey: FinishedSurvey; picking: ColumnPicking }) {
  const { rows, trees, totals, flagGroups, notices, columnsNotFound, columnsToPick } = survey
  return (
    <div className="space-y-5">
      <Step number={2} title="What was found">
        <div className="space-y-4">
          <Totals totals={totals} rowCount={rows.length} />
          <Notices notices={notices} />
          {columnsToPick.length > 0 && (
            <details className="group rounded-sm border border-lichen/40 bg-lichen-paper">
              <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                <span className="font-semibold text-lichen">Columns not recognised</span>
                {columnsNotFound.length > 0 && (
                  <span className="min-w-0 grow basis-80">Nothing was read for: {columnsNotFound.join(', ')}.</span>
                )}
                <span className="font-semibold text-moss underline underline-offset-3">
                  <span className="group-open:hidden">Choose columns</span>
                  <span className="hidden group-open:inline">Close</span>
                </span>
              </summary>
              <div className="border-t border-lichen/40 px-4 pt-3 pb-4">
                <p className="max-w-[80ch]">
                  If a column is in your file under another heading, choose it here. Otherwise leave
                  it blank. Each column is listed with a few of its values.
                </p>
                <ColumnPicker title="Columns not recognised" columnsToPick={columnsToPick} {...picking} />
              </div>
            </details>
          )}
          {rows.length === 0 && (
            <p className="border-l-4 border-lichen bg-lichen-paper p-4">
              The tree file has headings but no trees, so there is nothing to download. Check it is
              the right file, or export it again.
            </p>
          )}
        </div>
      </Step>
      {rows.length > 0 && (
        <Step number={3} title="Check">
          <div className="grid gap-x-8 gap-y-8 @6xl:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            <FlagSummary groups={flagGroups} />
            <TreePlot trees={trees} />
            <PreviewTable rows={rows} />
          </div>
        </Step>
      )}
    </div>
  )
}
