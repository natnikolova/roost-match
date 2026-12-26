import { PLOT_COLOURS } from './look.ts'

const LONGEST_BAR = 140

/** A round number of metres, drawn to the plot's scale, beside an arrow pointing north. */
export function ScaleBar({ metresPerPixel }: { metresPerPixel: number }) {
  const metres = roundDown(LONGEST_BAR * metresPerPixel)
  const width = metres / metresPerPixel
  const label = `${metres.toLocaleString('en-GB')} m`
  return (
    <div className="flex items-end gap-4 text-sm" style={{ color: PLOT_COLOURS.scaleBar }}>
      <svg width="14" height="34" viewBox="0 0 14 34" role="img" aria-label="North is up">
        <path d="M7 0 12 11 7 8 2 11Z" fill="currentColor" />
        <path d="M7 8V19" stroke="currentColor" strokeWidth="1.5" />
        <text x="7" y="33" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">
          N
        </text>
      </svg>
      <div role="img" aria-label={`Scale bar: ${label}`}>
        <p className="text-center tabular-nums" style={{ width }}>
          {label}
        </p>
        <div className="h-2 border-2 border-t-0" style={{ width, borderColor: PLOT_COLOURS.scaleBar }} />
      </div>
    </div>
  )
}

/** The nearest 1, 2 or 5 followed by zeros that isn't more. */
function roundDown(number: number): number {
  const power = 10 ** Math.floor(Math.log10(number))
  return ([5, 2, 1].find((step) => step * power <= number) ?? 1) * power
}
