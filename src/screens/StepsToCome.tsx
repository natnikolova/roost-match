const STEPS = [
  [2, 'What was found', 'Trees, PRFs, and any that don’t match.'],
  [3, 'Check', 'Anything missing or changed, a map of the trees, and every row.'],
  [4, 'Save', 'One All GLTA spreadsheet, as Excel or CSV.'],
] as const

/** What happens once both files are selected. */
export function StepsToCome() {
  return (
    <ol start={2} className="steps-to-come max-w-2xl space-y-4 pt-3" aria-label="Next steps">
      {STEPS.map(([number, title, what]) => (
        <li key={number} className="flex items-center gap-4">
          <span className="tree-tag scale-90" aria-hidden="true">
            {number}
          </span>
          <p className="text-mist">
            <strong className="mr-2 font-display text-2xl leading-none text-moonlight">{title}</strong>
            {what}
          </p>
        </li>
      ))}
    </ol>
  )
}
