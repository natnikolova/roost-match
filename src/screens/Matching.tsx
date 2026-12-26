/** Shown while the files are read. The marks are a bat's calls, as a sonogram shows them. */
export function Matching() {
  return (
    <div className="matching paper flex items-center gap-5 p-6">
      <svg viewBox="0 0 132 48" className="calls h-12 shrink-0" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((call) => (
          <path
            key={call}
            d={`M${6 + call * 22} 4c2 14 4 26 10 38`}
            fill="none"
            stroke="var(--color-moss)"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ animationDelay: `${call * 0.16}s` }}
          />
        ))}
      </svg>
      <p role="status" className="font-display text-2xl leading-tight font-bold">
        Matching PRFs to their trees…
      </p>
    </div>
  )
}
