#!/usr/bin/env -S bun
import { gzipSync } from 'node:zlib'
import { relative } from 'node:path'
import { elements } from './src/lib/el.js'
import { renderPpt } from './src/lib/ppt.js'
import { exportIcons } from './tool/icon.js'
import { layouts, prune } from './tool/lib/layout.js'
import { svgOptimize } from './tool/lib/svgMinify.js'

const selected = await layouts(process.argv.slice(2))
await exportIcons()
for (const config of selected) {
  const { copy, layout, file } = config
  for (const [lang, text] of Object.entries(copy)) {
    const path = file(lang)
    const raw = renderPpt(lang, text, elements, layout)
    const svg = svgOptimize(raw, path, false).data + '\n'
    const bytes = await Bun.write(path, svg)
    const gzip = gzipSync(svg, { level: 9 }).length
    console.log(`gen ${relative(import.meta.dirname, path)} (${bytes} B, gzip ${gzip} B)`)
  }
  await prune(config)
}
