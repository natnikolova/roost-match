import type { StoppedSurvey } from '../processSurvey.ts'
import { ColumnPicker, type ColumnPicking } from './ColumnPicker.tsx'
import { ErrorList } from './ErrorList.tsx'

/** Why nothing can be exported yet, with the columns to pick if that may solve it. */
export function Problems({ survey, picking }: { survey: StoppedSurvey; picking: ColumnPicking }) {
  // Columns that can be left blank wait for the review, where it shows what they would add.
  const neededColumns = survey.columnsToPick
    .map((toPick) => ({ ...toPick, fields: toPick.fields.filter(({ required }) => required) }))
    .filter(({ fields }) => fields.length > 0)
  return (
    <div className="space-y-4">
      <ErrorList errors={survey.errors} />
      {neededColumns.length > 0 && (
        <ColumnPicker title="Choose the missing columns" columnsToPick={neededColumns} {...picking}>
          <p className="mt-1 text-sm">
            Each column is listed with a few of its values. Your file isn't changed.
          </p>
        </ColumnPicker>
      )}
    </div>
  )
}
