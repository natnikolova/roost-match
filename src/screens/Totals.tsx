import type { SurveyTotals } from '../processSurvey.ts'

export function Totals({ totals, rowCount }: { totals: SurveyTotals; rowCount: number }) {
  const figures = [
    ['trees', totals.trees],
    ['PRFs', totals.prfs],
    ['rows in All GLTA', rowCount],
  ] as const
  const leftovers = [
    ['PRFs left out (no matching tree)', totals.unmatchedPrfs],
    ['Trees with no linked PRF', totals.treesWithoutPrfs],
  ] as const
  return (
    <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        {figures.map(([label, count]) => (
          <div key={label} className="flex flex-row-reverse items-baseline gap-2">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="font-display text-5xl leading-none font-bold">{format(count)}</dd>
          </div>
        ))}
      </dl>
      <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-1">
        {leftovers.map(([label, count]) => (
          <div key={label} className="contents">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="text-right font-semibold tabular-nums">{format(count)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const format = (count: number) => count.toLocaleString('en-GB')
