import { existsSync } from 'node:fs'
import { readdir, rmdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = join(import.meta.dirname, '../..')
const source = join(root, 'src/ppt')

export async function layouts(requested = []) {
  const names = (await readdir(source, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && existsSync(join(source, entry.name, 'conf.js')))
    .map((entry) => entry.name)
    .sort()
  for (const name of requested) {
    if (!names.includes(name)) throw Error('Unknown layout ' + name)
  }
  const selected = requested.length ? [...new Set(requested)] : names
  return Promise.all(
    selected.map(async (name) => {
      const { default: config } = await import(pathToFileURL(join(source, name, 'conf.js')).href)
      const { ver, layout, copy } = config
      if (!Number.isSafeInteger(ver) || ver < 1 || !layout || !Object.keys(copy ?? {}).length)
        throw Error('Invalid layout ' + name)
      const dir = join(root, 'out/ppt', name)
      return { name, layout, copy, dir, ver, file: (lang) => join(dir, String(ver), lang + '.svg') }
    })
  )
}

// Only remove superseded exports. Leave unrelated files and newer versions alone.
export async function prune({ dir, ver, copy }) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^[1-9]\d*$/.test(entry.name) || Number(entry.name) >= ver) continue
    const path = join(dir, entry.name)
    for (const file of await readdir(path, { withFileTypes: true })) {
      if (file.isFile() && file.name.endsWith('.svg') && Object.hasOwn(copy, file.name.slice(0, -4)))
        await unlink(join(path, file.name))
    }
    if (!(await readdir(path)).length) await rmdir(path)
  }
}
