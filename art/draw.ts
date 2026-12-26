import { writeFile } from 'node:fs/promises'
import { moon } from './moon.ts'
import { oldTree } from './oldTree.ts'
import { woods } from './woods.ts'

const folder = new URL('../src/art/', import.meta.url)
const drawings = { 'moon.svg': moon, 'old-tree.svg': oldTree, 'woods.svg': woods }

for (const [name, svg] of Object.entries(drawings)) {
  await writeFile(new URL(name, folder), `${svg}\n`)
  console.log(`${name}: ${Math.round(svg.length / 1024)} KB`)
}
