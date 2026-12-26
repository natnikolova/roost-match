import type { SourceFile } from '../src/reading/readTable.ts'

/** A CSV file with exactly this text. */
export function csvOf(name: string, text: string): SourceFile {
  return { name, bytes: new TextEncoder().encode(text) }
}
