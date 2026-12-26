import type { ReactNode } from 'react'

interface Props {
  number: number
  title: string
  children: ReactNode
  className?: string
}

/** One step of the job on its own sheet of paper, with a numbered tree tag. */
export function Step({ number, title, children, className = '' }: Props) {
  return (
    <section aria-labelledby={`step-${number}`} className={`paper p-5 xl:p-6 ${className}`}>
      <StepHeading number={number} title={title} />
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function StepHeading({ number, title }: { number: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="tree-tag" aria-hidden="true">
        {number}
      </span>
      <h2 id={`step-${number}`} className="font-display text-3xl leading-none font-bold">
        <span className="sr-only">Step {number}: </span>
        {title}
      </h2>
    </div>
  )
}
