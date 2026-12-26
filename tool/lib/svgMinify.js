import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { optimize } from 'svgo'

const root = resolve(import.meta.dirname, '../..')
const source = join(root, 'src')
const animated = [
  {
    name: 'preset-default',
    params: {
      overrides: {
        inlineStyles: false,
        // Animation keyframes can reveal initially transparent layers.
        removeHiddenElems: false,
        collapseGroups: false,
        moveGroupAttrsToElems: false,
        mergePaths: false,
        cleanupIds: false
      }
    }
  }
]

export function svgOptimize(raw, path = 'out.svg', multipass = true) {
  return optimize(raw, {
    path,
    multipass,
    ...(raw.includes('<style') ? { plugins: animated } : {})
  })
}

// Element exports are embedded in the slides, never published as badges.
export function badgePath(input) {
  const path = isAbsolute(input) || input.startsWith('src/') ? resolve(root, input) : resolve(source, input)
  const name = relative(source, path)
  if (!name.endsWith('.svg') || name.startsWith('..') || name.startsWith('el/') || isAbsolute(name)) return
  return name
}

export async function writeBadge(name, raw) {
  const path = join(root, 'out', name)
  if (raw === null) {
    await rm(path, { force: true })
    console.log('rm out/' + name)
    return
  }
  const { data } = svgOptimize(raw, join(source, name))
  const bytes = await Bun.write(path, data.trimEnd() + '\n')
  console.log(`minify out/${name} (${Buffer.byteLength(raw)} -> ${bytes} B)`)
}

export async function minify(input) {
  const files = input.length ? input : new Bun.Glob('**/*.svg').scanSync({ cwd: source })
  const names = new Set(Array.from(files, badgePath).filter(Boolean))
  for (const name of names) {
    const path = join(source, name)
    await writeBadge(name, existsSync(path) ? await Bun.file(path).text() : null)
  }
}
