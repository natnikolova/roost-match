import type { Tree } from '../reading/fields.ts'
import { isExcelError, isMissing } from '../reading/readTable.ts'
import { listOf, MOST_ROWS, rowsNumbered } from '../wording.ts'

/** Says so when the trees of a file aren't all from the same project, or some don't name one. */
export function describeProjects(trees: Tree[], fileName: string): string[] {
  const named = trees.filter(({ project }) => !isMissing(project) && !isExcelError(project))
  if (named.length === 0) return []

  const notices: string[] = []
  const byName = Map.groupBy(named, ({ project }) => tidied(project).toLowerCase())
  if (byName.size > 1) {
    const projects = [...byName.values()].map(
      (sameName) => `${tidied(sameName[0]?.project)} (${countTrees(sameName.length)})`,
    )
    notices.push(
      `${fileName} has trees from ${byName.size} projects: ${listOf(projects)}. They are numbered together. Check that they belong in one file.`,
    )
  }
  const blank = trees.filter(({ project }) => isMissing(project))
  if (blank.length > 0) {
    const rows = rowsNumbered(blank.map(({ rowNumber }) => rowNumber), MOST_ROWS)
    notices.push(
      `${countTrees(blank.length)} ${blank.length === 1 ? 'has' : 'have'} no project: ${rows} of ${fileName}.`,
    )
  }
  return notices
}

function tidied(project: unknown): string {
  return String(project).trim().replace(/\s+/g, ' ')
}

function countTrees(count: number): string {
  return `${count} ${count === 1 ? 'tree' : 'trees'}`
}
