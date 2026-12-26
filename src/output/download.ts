/** Saves bytes through the browser's normal download, without any request. */
export function download(fileName: string, bytes: Uint8Array<ArrayBuffer>, type: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // The browser may still be reading the file just after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
