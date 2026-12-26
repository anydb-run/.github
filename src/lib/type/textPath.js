import { join } from 'node:path'

const script = join(import.meta.dirname, 'font2svg.py')
const rtl = new Set(['ar', 'ckb', 'fa', 'he', 'ug', 'ur'])
const glyph = (i) => 'g' + i.toString(36)

// Prefer a word boundary near the middle, including for scripts without spaces.
function wrap(text, lang, limit) {
  if (text.length <= limit) return [text]
  const segmenter = new Intl.Segmenter(lang, { granularity: 'word' })
  const cuts = [...segmenter.segment(text)].filter((s) => s.index && s.isWordLike)
  if (!cuts.length) return [text]
  const distance = ({ index }) => Math.abs(index - text.length / 2)
  const { index } = cuts.sort((a, b) => distance(a) - distance(b))[0]
  return [text.slice(0, index).trim(), text.slice(index).trim()]
}

// Keep each invocation of the One intact, even when the lines differ in length.
function captionRows(text, lang, cjk) {
  if (text.length <= (cjk ? 20 : 32)) return [text]
  const parts = ['th', 'lo', 'km'].includes(lang) ? text.split(' ') : text.split(/(?<=[,،፣、，၊])\s*/u)
  if (parts.length !== 3) return wrap(text, lang, 32)
  // Combining marks share the base glyph's advance.
  if (text.replace(/\p{Mark}/gu, '').length > 54) return parts
  const cut = parts[0].length >= parts[2].length ? 1 : 2
  return [parts.slice(0, cut).join(' '), parts.slice(cut).join(' ')]
}

function prepare({ lang, caption, cta, items }) {
  const chinese = lang.startsWith('zh')
  const cjk = chinese || lang === 'ja' || lang === 'ko'
  const spec = (key, text, tracking = 0) => ({ key, text, weight: key === 'cta' ? 650 : 550, tracking })
  const rows = captionRows(caption, lang, cjk)
  const services = items.map(({ id, text }) => {
    let lines = wrap(text, lang, cjk ? 7 : 13)
    if (lang === 'en' && ['s3', 'db', 'fn', 'dns'].includes(id)) lines = text.replace(' ', '\n').split('\n')
    if (chinese && id === 'fn' && text.length > 4) lines = [text.slice(0, 4), text.slice(4)]
    return { id, lines }
  })
  const specs = [
    ...services.flatMap(({ id, lines }) => lines.map((text, i) => spec(id + i, text))),
    ...rows.map((text, i) => spec('caption' + i, text, chinese ? 0.04 : lang === 'en' ? 0.005 : 0)),
    spec('cta', cta, chinese ? 0.04 : lang === 'en' ? 0.01 : 0)
  ]
  return { lang, rtl: rtl.has(lang), specs, items: services, caption, rows }
}

// Shape once for all layouts. The same em-space glyphs serve both resolutions.
export function typography(copies) {
  const jobs = copies.map(prepare)
  const cmd = Bun.which('uv') ? ['uv', 'run', '--script'] : ['python3']
  const input = jobs.map(({ lang, rtl, specs }) => ({ lang, rtl, specs }))
  const result = Bun.spawnSync([...cmd, script], {
    stdin: Buffer.from(JSON.stringify(input)),
    stdout: 'pipe',
    stderr: 'pipe'
  })
  if (result.exitCode !== 0) throw Error(result.stderr.toString().trim())
  return JSON.parse(result.stdout.toString()).map(({ line, paths }, i) => {
    const defs = paths
      .filter(([, d]) => d)
      .map(([j, d]) => `<path id="${glyph(j)}" pathLength="1" d="${d}"/>`)
      .join('')
    return { ...jobs[i], line, defs }
  })
}

export function lettering({ lang, line, rows, items }, { labelSize, button, w }) {
  const size = 24
  const ctaSize = Math.round(button[3] * (lang.startsWith('zh') ? 0.405 : 0.44))
  const scales = {
    cta: Math.min(ctaSize / 1000, (button[2] * 0.65) / line.cta.width, (button[3] * 0.48) / line.cta.height)
  }
  for (const { id, lines } of items) {
    const keys = lines.map((_, i) => id + i)
    const maxWidth = w < 900 ? 138 : 164
    const scale = Math.min(
      labelSize / 1000,
      ...keys.flatMap((k) => [maxWidth / line[k].width, (labelSize * 1.08) / line[k].height])
    )
    for (const key of keys) scales[key] = scale
  }
  const label = (key, y = 0, x = 0, next) => {
    const row = line[key]
    const body = row.shape
      .map(
        ([i, pos, dy]) =>
          `<use href="#${glyph(i)}" x="${pos - row.x}"${dy ? ` y="${dy}"` : ''}${next ? ` style="--letter:${next(row.shape.length)}s"` : ''}/>`
      )
      .join('')
    return `<g transform="translate(${x} ${y}) scale(${scales[key] ?? size / 1000}) translate(0 ${-row.y})">${body}</g>`
  }
  const metrics = rows.map((_, i) => line['caption' + i])
  const height = (Math.max(...metrics.map((row) => row.height)) * size) / 1000
  const leading = Math.max(size * 1.18, height + size * 0.14)
  const block = {
    glyphScale: size / 1000,
    width: (Math.max(...metrics.map((row) => row.width)) * size) / 1000,
    height: height + (rows.length - 1) * leading,
    body: rows.map((_, i) => label('caption' + i, leading * (i - (rows.length - 1) / 2))).join('')
  }
  return { label, caption: block, size, ctaWidth: line.cta.width * scales.cta }
}
