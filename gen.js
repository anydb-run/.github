#!/usr/bin/env -S bun
import { readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import write from '@3-/write'
import { loadElements } from './src/lib/el.js'
import { svgOptimize } from './tool/lib/svgMinify.js'

const ROOT = import.meta.dirname,
  EL_DIR = join(ROOT, 'src/el'),
  PPT_DIR = join(ROOT, 'src/ppt'),
  OUT_PPT_DIR = join(ROOT, 'out/ppt'),
  LANG_LI = ['zh', 'en'],
  main = async () => {
    const el = await loadElements(EL_DIR),
      entry_li = (await readdir(PPT_DIR, { withFileTypes: true }))
        .filter((e) => e.isFile() && e.name.endsWith('.js'))
        .sort((a, b) => a.name.localeCompare(b.name))

    for (const entry of entry_li) {
      const id = basename(entry.name, '.js'),
        mod = await import(pathToFileURL(join(PPT_DIR, entry.name)).href),
        render = mod.default
      if (typeof render !== 'function') {
        throw new Error('Missing default export in src/ppt/' + entry.name)
      }
      for (const lang of LANG_LI) {
        const raw = render(lang, el),
          out_path = join(OUT_PPT_DIR, id, lang + '.svg'),
          { data } = svgOptimize(raw, out_path),
          final_svg = data.endsWith('\n') ? data : data + '\n'
        write(out_path, final_svg)
        console.log(
          'gen out/ppt/' +
            id +
            '/' +
            lang +
            '.svg (' +
            Buffer.byteLength(raw) +
            ' -> ' +
            Buffer.byteLength(final_svg) +
            ' B)'
        )
      }
    }
  }

await main()
