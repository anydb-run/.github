#!/usr/bin/env -S bun
import { parseArgs } from 'node:util'
import { gzipSync } from 'node:zlib'
import { dirname, relative } from 'node:path'
import { elements } from './src/lib/el.js'
import { renderPpt } from './src/lib/ppt.js'
import { typography } from './src/lib/type/textPath.js'
import { exportIcons } from './tool/icon.js'
import { layouts, prune } from './tool/lib/layout.js'
import { locales } from './tool/lib/locale.js'
import { svgOptimize } from './tool/lib/svgMinify.js'

const { positionals, values } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: { lang: { type: 'string', multiple: true } }
})
const selected = layouts(positionals)
const translations = typography(await locales(values.lang))
await exportIcons()
for (const copy of translations) {
  for (const { layout, file } of selected) {
    const path = file(copy.lang)
    const raw = renderPpt(copy, elements, layout)
    const svg = svgOptimize(raw, path, { slide: true }).data + '\n'
    const bytes = await Bun.write(path, svg)
    const gzip = gzipSync(svg, { level: 9 }).length
    console.log(`gen ${relative(import.meta.dirname, path)} (${bytes} B, gzip ${gzip} B)`)
  }
}
for (const { lang } of translations) await prune(dirname(selected[0].file(lang)), selected)
