import type { SurveyTotals } from '../processSurvey.ts'

export function Totals({ totals, rowCount }: { totals: SurveyTotals; rowCount: number }) {
  const figures = [
    ['Trees', totals.trees],
    ['PRFs', totals.prfs],
    ['Rows in All GLTA', rowCount],
    ['PRFs left out (no matching tree)', totals.unmatchedPrfs],
    ['Trees left out (no linked PRF)', totals.treesWithoutPrfs],
  ] as const
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3">
      {figures.map(([label, count]) => (
        <div key={label}>
          <dt className="text-sm text-slate-700">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{count}</dd>
        </div>
      ))}
    </dl>
  )
}
