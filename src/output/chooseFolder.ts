import type { OutputFolder } from './saveToFolder.ts'

declare global {
  interface Window {
    /** Chrome and Edge only, and not yet in TypeScript's own types. */
    showDirectoryPicker?(options: { id: string; mode: 'readwrite' }): Promise<OutputFolder>
  }
}

export function canChooseFolder(): boolean {
  return window.showDirectoryPicker !== undefined
}

/**
 * Opens the browser's folder picker, which starts where it was last used. Null when no folder can
 * be used: the browser doesn't say whether the user cancelled or a company policy blocked it.
 */
export async function chooseFolder(): Promise<OutputFolder | null> {
  try {
    return (await window.showDirectoryPicker?.({ id: 'all-glta', mode: 'readwrite' })) ?? null
  } catch (error) {
    console.warn(error)
    return null
  }
}
