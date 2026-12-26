import type { Rating } from '../pipeline/ratings.ts'
import { LEGEND_RATINGS, lookOf, PLOT_COLOURS } from './look.ts'

/** A tree's mark, centred on 0, 0. The halo keeps it apart from marks it overlaps. */
export function RatingMark({ rating }: { rating: Rating | null }) {
  const { path, fill, edge } = lookOf(rating)
  return (
    <>
      <path d={path} fill="none" stroke={PLOT_COLOURS.panel} strokeWidth={4} strokeLinejoin="round" />
      <path d={path} fill={fill} stroke={edge} strokeWidth={rating === null ? 2 : 1} strokeLinejoin="round" />
    </>
  )
}

/** The same mark on its own, for beside text. */
export function RatingKey({ rating }: { rating: Rating | null }) {
  return (
    <svg width="18" height="18" viewBox="-9 -9 18 18" aria-hidden="true" className="shrink-0">
      <RatingMark rating={rating} />
    </svg>
  )
}

export function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
      <span className="text-slate-700">Indicative Tree PRF, highest first:</span>
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {LEGEND_RATINGS.map((rating) => (
          <li key={String(rating)} className="flex items-center gap-1.5">
            <RatingKey rating={rating} />
            {lookOf(rating).name}
          </li>
        ))}
      </ul>
    </div>
  )
}
