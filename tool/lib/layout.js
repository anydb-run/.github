import { readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import mobile from '../../src/ppt/mobile.js'
import wide from '../../src/ppt/wide.js'

const config = { mobile, wide }
const out = join(import.meta.dirname, '../../out')

export function layouts(requested = []) {
  const names = requested.length ? [...new Set(requested)] : Object.keys(config)
  return names.map((name) => {
    if (!Object.hasOwn(config, name)) throw Error('Unknown layout ' + name)
    const { ver, layout } = config[name]
    if (!Number.isSafeInteger(ver) || ver < 1) throw Error('Invalid version for ' + name)
    return { name, layout, ver, file: (lang) => join(out, lang, name + '.' + ver + '.svg') }
  })
}

// Prune only older exports for the layouts built successfully in this run.
export async function prune(dir, selected) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const match = /^([a-z]+)\.([1-9]\d*)\.svg$/.exec(entry.name)
    if (!entry.isFile() || !match) continue
    if (selected.some(({ name, ver }) => name === match[1] && ver > Number(match[2]))) {
      await unlink(join(dir, entry.name))
    }
  }
}
