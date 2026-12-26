import { expect, test } from 'bun:test'
import site from '../src/el/site.json'
import { icon } from '../src/lib/icon/index.js'
import { standalone } from '../tool/icon.js'
import { arrival, count, entry, fall, finish, stagger } from '../src/lib/time.js'
import { existsSync } from 'node:fs'
import load from '@i18n.site/nt/load.js'
import { CODE } from '@i18n.site/lang/CODE.js'
import { layouts } from '../tool/lib/layout.js'
import { locales, parseCopy } from '../tool/lib/locale.js'

function checkSvg(svg) {
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  const defined = new Set(ids)
  expect(defined.size).toBe(ids.length)
  for (const [, id] of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) expect(defined.has(id)).toBe(true)
  expect(svg).toContain('prefers-reduced-motion')
  expect(svg).not.toMatch(/<script|<image|<foreignObject/)
}

test('published icons match the individual exports', async () => {
  for (const id of Object.keys(icon)) {
    const svg = await Bun.file(new URL(`../src/el/ic/${id}.svg`, import.meta.url)).text()
    expect(svg).toBe(standalone(id))
    expect(svg).toContain('class="draft"')
    const strokes = svg.match(/<path [^>]*class="ink"[^>]*>/g)
    const starts = new Set()
    for (const stroke of strokes) {
      expect(stroke).toContain('pathLength="100"')
      expect(stroke.match(/ d="([^"]+)"/)[1].match(/[Mm]/g)).toHaveLength(1)
      starts.add(stroke.match(/--at:([.\d]+)s/)[1])
    }
    expect(starts.size).toBeGreaterThanOrEqual(5)
    expect(svg).toContain('class="project"')
    expect(svg).toContain('class="pour"')
    checkSvg(svg)
  }
})

const translations = await locales()
const siteCopy = new URL('../../site/anydb/site/i18n/', import.meta.url)
test.skipIf(!existsSync(siteCopy))('captions match the local AnyDB site', async () => {
  for (const { lang, caption } of translations) {
    const copy = load(await Bun.file(new URL(lang + '/_.nt', siteCopy)).text())
    expect(caption, lang).toBe(copy.brief)
  }
})

test('targeted builds reject unknown languages and remove duplicates', async () => {
  await expect(locales(['../'])).rejects.toThrow('Unknown language')
  expect((await locales(['fr', 'fr', 'it'])).map(({ lang }) => lang)).toEqual(['fr', 'it'])
})

test('translations cover the language list and reject incomplete copy', async () => {
  expect(translations.map(({ lang }) => lang)).toEqual(CODE)
  const raw = await Bun.file('i18n/zh/anydb.nt').text()
  expect(() => parseCopy('zh', raw.replace(/^cta:.*$/m, ''))).toThrow('zh: missing cta')
  expect(() => parseCopy('zh', raw + '\nextra: xxx')).toThrow('unexpected translation keys')
  expect(translations.find(({ lang }) => lang === 'en').caption).toBe(
    'All springs from One, moves in One, returns to One'
  )
})
for (const { name: layout, ver, file } of layouts()) {
  for (const { lang, caption } of translations) {
    test(`${layout} ${lang} references are self-contained and current`, async () => {
      if (lang === 'zh' || lang === 'en') {
        const path = `out/${lang}/${layout}.${ver}.svg`
        const readme = lang === 'zh' ? 'README.md' : 'profile/README.md'
        const page = await Bun.file(readme).text()
        expect(page).toContain(path + '"')
        expect(page).toContain(path + '#still"')
      }
      const svg = await Bun.file(file(lang)).text()
      expect(svg).toContain(`lang="${lang}"`)
      const title = svg.match(/<title>AnyDB · (.*?)<\/title>/)?.[1]
      expect(
        title
          ?.replaceAll('&apos;', "'")
          .replaceAll('&quot;', '"')
          .replaceAll('&lt;', '<')
          .replaceAll('&gt;', '>')
          .replaceAll('&amp;', '&')
      ).toBe(caption)
      const pen = [...svg.matchAll(/<path [^>]*class="word-pen"[^>]*>/g)]
      expect(pen).toHaveLength(9)
      expect(pen).toHaveLength(site.pen.length)
      let previous = 0
      for (const [i, [path]] of pen.entries()) {
        expect(path).toContain('pathLength="100"')
        expect(path.match(/ d="([^"]+)"/)[1].match(/[Mm]/g)).toHaveLength(1)
        const [, span, delay] = path.match(/write-mark ([.\d]+)s linear ([.\d]+)s both/)
        expect(+delay).toBeGreaterThanOrEqual(previous)
        expect(+span).toBeGreaterThan(0)
        previous = +delay + +span
        expect(+delay).toBe(site.pen[i][0])
        expect(previous).toBeCloseTo(site.pen[i][1], 4)
      }
      expect(previous).toBeCloseTo(site.clock.start, 4)
      expect(svg).not.toContain('word-trace')
      expect(svg.match(/class="label"/g)).toHaveLength(6)
      const curves = [...svg.matchAll(/\.(?:reach|read)\d+\{animation:\w+ [\d.]+s linear\(([^)]+)\)/g)]
      expect(curves).toHaveLength(2 * count)
      for (const [, points] of curves) {
        const [initial, launch] = points.split(',', 2)
        expect(initial).toBe('1 0%')
        expect(launch).toMatch(/^1 [\d.]+%$/)
      }
      expect(svg.match(/class="wire"/g)).toHaveLength(1 + 2 * count)
      expect(svg.match(/class="spoke"/g)).toHaveLength(count)
      expect(svg.match(/class="arc"/g)).toHaveLength(count)
      expect(svg.match(/class="pickup"/g)).toHaveLength(6)
      for (const name of ['button-outline', 'button-type', 'button-arrows', 'button-wipe']) {
        expect(svg).toContain(`class="${name}"`)
      }
      expect(svg.match(/class="clearance"/g)).toHaveLength(count)
      expect(svg.match(/--letter:0s/g).length).toBeGreaterThanOrEqual(count + 1)
      expect(svg).toMatch(/<g [^>]*class="threads"[^>]*opacity="0"/)
      const entries = [...svg.matchAll(/--entry:([\d.]+)s/g)].map(([, t]) => Number(t))
      expect(entries).toEqual(Array.from({ length: count }, (_, i) => entry(i)))
      expect(svg.match(/class="sketch-[0-3]"/g)).toHaveLength(4)
      const hits = [...svg.matchAll(/--hit:([\d.]+)s/g)].map(([, t]) => Number(t))
      expect(hits).toEqual(Array.from({ length: count }, (_, i) => arrival(i)))
      expect(svg.match(/class="slot"/g)).toHaveLength(6)
      expect(svg.match(/class="hub-face"/g)).toHaveLength(1)
      for (const arc of ['origin-ring', 'divider', 'bore']) {
        const path = svg.match(new RegExp(`<path [^>]*class="${arc}"[^>]*>`))
        expect(path?.[0]).toContain('pathLength="100"')
      }
      expect(svg).not.toMatch(/>\s*[XYZ]\s*<|NaN|Infinity/)
      expect(svg).toContain('class="dimensions"')
      expect(svg).not.toContain('class="r-dark"')
      const face = svg.indexOf('class="hub-face"')
      expect(svg.indexOf('class="sf0"')).toBeLessThan(face)
      expect(svg.indexOf('class="pf0"')).toBeGreaterThan(face)
      expect(svg).not.toContain('@keyframes hide')
      const arrivals = [...svg.matchAll(/--hit:[\d.]+s;--start:([\d.]+)s/g)].map(([, t]) => Number(t) + fall)
      expect(arrivals).toHaveLength(6)
      for (let i = 0; i < 3; i++) {
        expect(arrivals[i]).toBe(arrivals[i + 3])
        expect(arrivals.filter((t) => Math.abs(t - finish + i * stagger) < 0.001)).toHaveLength(2)
      }
      expect(svg).toContain('transform:scale(0);opacity:0;visibility:hidden')
      checkSvg(svg)
    })
  }
}
