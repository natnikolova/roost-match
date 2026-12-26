import type { OutputFile } from './makeFile.ts'

/** The parts of the browser's folder handle that saving needs. */
export interface OutputFolder {
  name: string
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
  getFileHandle(name: string, options?: { create?: boolean }): Promise<WritableFile>
  removeEntry(name: string): Promise<void>
}

interface WritableFile {
  createWritable(): Promise<{
    write(bytes: Uint8Array<ArrayBuffer>): Promise<void>
    close(): Promise<void>
    abort(): Promise<void>
  }>
}

/** Saves the file into the folder and gives the name it was saved under. */
export async function saveToFolder(folder: OutputFolder, file: OutputFile): Promise<string> {
  // Asks the user only if the browser has withdrawn the permission given with the folder.
  await folder.requestPermission({ mode: 'readwrite' })
  const name = await freeName(folder, file.name)
  const handle = await folder.getFileHandle(name, { create: true })
  try {
    await write(handle, file)
  } catch (error) {
    // Otherwise the new file stays in the folder, empty.
    await folder.removeEntry(name).catch(() => {})
    throw error
  }
  return name
}

async function write(handle: WritableFile, file: OutputFile): Promise<void> {
  const writable = await handle.createWritable()
  try {
    await writable.write(file.bytes)
    await writable.close()
  } catch (error) {
    await writable.abort().catch(() => {})
    throw error
  }
}

/** The name itself, or the first of "name (1)", "name (2)"… that nothing in the folder has. */
async function freeName(folder: OutputFolder, name: string): Promise<string> {
  const dot = name.lastIndexOf('.')
  let candidate = name
  for (let number = 1; await isTaken(folder, candidate); number++)
    candidate = `${name.slice(0, dot)} (${number})${name.slice(dot)}`
  return candidate
}

async function isTaken(folder: OutputFolder, name: string): Promise<boolean> {
  try {
    await folder.getFileHandle(name)
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return false
    // A folder has the name.
    if (error instanceof DOMException && error.name === 'TypeMismatchError') return true
    throw error
  }
}
