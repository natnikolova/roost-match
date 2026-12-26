const listFormat = new Intl.ListFormat('en-GB')

/** "a, b and c". */
export function listOf(items: string[]): string {
  return listFormat.format(items)
}

/** "a, b and 1,200 more". */
export function listWithMore(items: string[], more: number): string {
  return listOf(more > 0 ? [...items, `${more.toLocaleString('en-GB')} more`] : items)
}

/** Lists the first items and counts the rest. */
export function firstFew(items: string[], most = 5): string {
  const shown = items.slice(0, most)
  return listWithMore(shown, items.length - shown.length)
}

/** How many row numbers a notice lists. */
export const MOST_ROWS = 20

/** "row 3" or "rows 3, 4 and 5". */
export function rowsNumbered(rowNumbers: number[], most?: number): string {
  return `${rowNumbers.length === 1 ? 'row' : 'rows'} ${firstFew(rowNumbers.map(String), most)}`
}

export function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
