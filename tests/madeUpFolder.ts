import type { OutputFolder } from '../src/output/saveToFolder.ts'

interface Options {
  /** Whether the page may save here. */
  permission?: PermissionState
  /** What that becomes when the page asks. */
  permissionWhenAsked?: PermissionState
  /** Names of folders inside the folder. */
  folders?: string[]
  /** Makes writing fail part-way, as when a disk is full. */
  full?: boolean
}

/** An in-memory stand-in for a folder on disk, as the browser hands it over. */
export function madeUpFolder(files: Record<string, Uint8Array>, options: Options = {}) {
  const { permissionWhenAsked = 'granted', folders = [], full = false } = options
  let { permission = 'granted' } = options

  const handle: OutputFolder = {
    name: 'Reports',
    requestPermission: async () => (permission = permissionWhenAsked),
    async getFileHandle(name, { create = false } = {}) {
      if (create && permission !== 'granted') throw new DOMException('Not allowed', 'NotAllowedError')
      if (folders.includes(name)) throw new DOMException('Is a folder', 'TypeMismatchError')
      if (!(name in files)) {
        if (!create) throw new DOMException('Not found', 'NotFoundError')
        files[name] = new Uint8Array()
      }
      return {
        async createWritable() {
          let written = new Uint8Array()
          return {
            async write(bytes) {
              if (full) throw new DOMException('Disk full', 'QuotaExceededError')
              written = bytes
            },
            // As in the browser, nothing reaches the file until it is closed.
            async close() {
              files[name] = written
            },
            async abort() {},
          }
        },
      }
    },
    async removeEntry(name) {
      delete files[name]
    },
  }
  return { handle, files }
}
