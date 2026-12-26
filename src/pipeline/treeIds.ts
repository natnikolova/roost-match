import type { Tree } from '../reading/fields.ts'
import { isMissing, type Cell } from '../reading/readTable.ts'

/** A properly numbered Tree ID, such as T01: the prefix t and the number 1. Capitals and spaces don't count. */
interface NumberedTreeId {
  prefix: string
  number: number
}

/** Null for anything that isn't a number from 1 up with an optional prefix, such as 0, T2? or TBC. */
export function readTreeId(treeId: Cell): NumberedTreeId | null {
  const [, prefix = '', digits] = /^(\p{L}[^\d?]*)?(\d+)$/u.exec(String(treeId ?? '').trim()) ?? []
  const number = Number(digits)
  return number >= 1 ? { prefix: prefix.replace(/\s/g, '').toLowerCase(), number } : null
}

/**
 * Keeps the Tree IDs only if they can be trusted on every tree, and otherwise sets them all to TBC.
 * Returns what to say on screen: why they are TBC, or which numbers the sequence skips.
 */
export function settleTreeIds(trees: Tree[], hasColumn: boolean): string[] {
  const problems = hasColumn ? findProblems(trees) : ['there is no Tree ID column']
  if (problems.length === 0) return describeGaps(trees)

  for (const tree of trees) tree.treeId = 'TBC'
  return [
    `Every Tree ID is TBC and rows are in OBJECTID order, because in the tree file ${problems.join('; ')}.`,
  ]
}

/** Every reason not to trust the Tree IDs, in words that say where to look. */
function findProblems(trees: Tree[]): string[] {
  const blank = trees.filter(({ treeId }) => isMissing(treeId))
  if (blank.length > 0 && blank.length === trees.length) return ['the Tree ID column is empty']

  const problems: string[] = []
  if (blank.length > 0) problems.push(`${rowsOf(blank)} ${blank.length === 1 ? 'has' : 'have'} no Tree ID`)

  const notNumbered = trees.filter(({ treeId }) => !isMissing(treeId) && !readTreeId(treeId))
  if (notNumbered.length > 0) {
    const values = new Set(notNumbered.map(({ treeId }) => String(treeId).trim()))
    problems.push(
      `${rowsOf(notNumbered)} ${notNumbered.length === 1 ? 'is' : 'are'} not numbered from 1 up (${firstFew([...values])})`,
    )
  }

  const byNumber = Map.groupBy(trees, ({ treeId }) => readTreeId(treeId)?.number)
  byNumber.delete(undefined)
  const repeats = [...byNumber].filter(([, sameNumber]) => sameNumber.length > 1)
  for (const [number, sameNumber] of repeats.slice(0, 3))
    problems.push(`${rowsOf(sameNumber)} have the same number (${number})`)
  if (repeats.length > 3)
    problems.push(`${repeats.length - 3} more ${repeats.length === 4 ? 'number is' : 'numbers are'} repeated`)

  const byPrefix = Map.groupBy(trees, ({ treeId }) => readTreeId(treeId)?.prefix)
  byPrefix.delete(undefined)
  if (byPrefix.size > 1) {
    const examples = [...byPrefix.values()].map(([tree]) => String(tree?.treeId).trim())
    problems.push(`the prefixes differ (${firstFew(examples)})`)
  }

  return problems
}

/** Which numbers the Tree IDs skip, counting from 1. Gaps are allowed, but a tree may be missing. */
function describeGaps(trees: Tree[]): string[] {
  const numbers = trees.flatMap(({ treeId }) => readTreeId(treeId)?.number ?? []).sort((a, b) => a - b)
  const gaps = numbers
    .map((number, index) => ({ from: (numbers[index - 1] ?? 0) + 1, to: number - 1 }))
    .filter(({ from, to }) => from <= to)
  if (gaps.length === 0) return []

  const countIn = (some: typeof gaps) => some.reduce((count, { from, to }) => count + to - from + 1, 0)
  const shown = gaps.slice(0, 10)
  const skipped = countIn(gaps)
  const list = listWithMore(
    shown.map(({ from, to }) => (from === to ? `${from}` : `${from}–${to}`)),
    skipped - countIn(shown),
  )
  return [
    `The Tree IDs skip ${skipped.toLocaleString('en-GB')} ${skipped === 1 ? 'number' : 'numbers'}: ${list}. Check that no trees are missing from the tree file.`,
  ]
}

function rowsOf(trees: Tree[]): string {
  const numbers = trees.map(({ rowNumber }) => String(rowNumber))
  return `${trees.length === 1 ? 'row' : 'rows'} ${firstFew(numbers)}`
}

function firstFew(items: string[]): string {
  const shown = items.slice(0, 5)
  return listWithMore(shown, items.length - shown.length)
}

const listFormat = new Intl.ListFormat('en-GB')

function listWithMore(items: string[], more: number): string {
  return listFormat.format(more > 0 ? [...items, `${more.toLocaleString('en-GB')} more`] : items)
}
