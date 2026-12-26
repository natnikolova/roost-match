import { useEffect, useState } from 'react'
import { processSurvey, type SurveyResult } from '../processSurvey.ts'
import type { SourceFile } from '../reading/readTable.ts'

/** Processes the two files as soon as both are chosen. Null until there is a result to show. */
export function useSurvey(trees: SourceFile | null, prfs: SourceFile | null): SurveyResult | null {
  const [result, setResult] = useState<SurveyResult | null>(null)

  useEffect(() => {
    setResult(null)
    if (!trees || !prfs) return

    let replaced = false
    processSurvey({ trees, prfs })
      .catch((error: unknown): SurveyResult => {
        console.error(error)
        return { ok: false, errors: ['Something went wrong in the app while matching these files.'] }
      })
      .then((latest) => {
        if (!replaced) setResult(latest)
      })
    return () => {
      replaced = true
    }
  }, [trees, prfs])

  return result
}
