import type { OutputFile } from './makeFile.ts'

/** Saves a file through the browser's normal download, without any request. */
export function download({ name, bytes, type }: OutputFile): void {
  const url = URL.createObjectURL(new Blob([bytes], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // The browser may still be reading the file just after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
