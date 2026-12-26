import { blueprint } from './blueprint.js'
import { model } from '../../src/el/model/icon.js'
import { paint, style } from '../../src/el/model/material.js'
import { svgOptimize } from '../lib/svgMinify.js'

export const icon = Object.fromEntries(Object.entries(model).map(([id, draw]) =>
  [id, `<g id="ic-${id}" class="gem">${blueprint(id, draw())}</g>`]))

// Standalone exports and the combined slide share one source of geometry.
// Slides include the materials once for the entire orbit.
export function standalone(id) {
  if (!Object.hasOwn(icon, id)) throw Error('Unknown icon ' + id)
  const raw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-48 -48 96 96" fill="none">
    <title>${id}</title><defs>${paint}<style>${style}
    @media (prefers-reduced-motion:reduce){*{animation:none!important}}</style></defs>${icon[id]}</svg>`
  return svgOptimize(raw).data + '\n'
}

export async function exportIcons() {
  for (const key of Object.keys(icon)) {
    const file = Bun.file(new URL(`../../src/el/ic/${key}.svg`, import.meta.url))
    const svg = standalone(key)
    if (!await file.exists() || await file.text() !== svg) await Bun.write(file, svg)
  }
}

if (import.meta.main) {
  const id = process.argv[2]
  if (id) process.stdout.write(standalone(id))
  else await exportIcons()
}
