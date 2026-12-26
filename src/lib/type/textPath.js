import { join } from 'node:path'

const SCRIPT = join(import.meta.dirname, 'font2svg.py')

const renderTextPaths = (specs) => {
  const cmd = Bun.which('uv') ? ['uv', 'run', '--script'] : ['python3']
  const result = Bun.spawnSync([...cmd, SCRIPT], {
    stdin: Buffer.from(JSON.stringify(specs)),
    stdout: 'pipe',
    stderr: 'pipe'
  })
  if (result.exitCode !== 0) throw new Error(result.stderr.toString().trim())
  return JSON.parse(result.stdout.toString())
}

export function lettering(lang, { items, caption, cta }, { labelSize, button }) {
  const spec = (key, text, size, weight, tracking = 0) => ({ key, text, size, weight, tracking })
  const ctaSize = Math.round(button[3] * (lang === 'zh' ? 0.405 : 0.44))
  // Measure at a shared em size, then fit the block uniformly to the wordmark.
  const size = 24
  const rows = caption
    .split('\n')
    .map((text, i) => spec('caption' + i, text, size, 550, lang === 'zh' ? 0.04 : 0.005))
  const { line, paths } = renderTextPaths([
    ...items.flatMap(({ id, lines }) => lines.map((line, i) => spec(id + i, line, labelSize, 550))),
    ...rows,
    { ...spec('cta', cta, ctaSize, 650, lang === 'zh' ? 0.04 : 0.01), latinButton: lang === 'en' }
  ])
  const glyph = (i) => 'g' + i.toString(36)
  const defs = paths
    .filter(([, d]) => d)
    .map(([i, d]) => `<path id="${glyph(i)}" pathLength="1" d="${d}"/>`)
    .join('')
  const label = (key, y = 0, x = 0, next) => {
    const row = line[key]
    const body = row.shape
      .map(
        ([i, pos]) =>
          `<use href="#${glyph(i)}" x="${pos - row.x}"${next ? ` style="--letter:${next()}s"` : ''}/>`
      )
      .join('')
    return `<g transform="translate(${x} ${y}) scale(${row.scale}) translate(0 ${-row.y})">${body}</g>`
  }
  const leading = size * 1.18
  const block = {
    glyphScale: line[rows[0].key].scale,
    width: Math.max(...rows.map(({ key }) => line[key].width)),
    height: Math.max(...rows.map(({ key }) => line[key].height)) + (rows.length - 1) * leading,
    body: rows.map(({ key }, i) => label(key, leading * (i - (rows.length - 1) / 2))).join('')
  }
  return { defs, label, caption: block, size, ctaWidth: line.cta.width }
}
