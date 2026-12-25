import { join } from 'node:path'
import read from '@1-/read'

const ICON_NAMES = ['s3', 'db', 'fn', 'dns', 'mail', 'more']

const mustMatch = (text, re, label) => {
  const m = text.match(re)
  if (!m) throw new Error('Missing ' + label)
  return m[0]
}

const loadIcon = async (icDir, name) => {
  const raw = await read(join(icDir, `${name}.svg`))
  const gMatch = raw.match(new RegExp(`<g id="ic-${name}"[\\s\\S]*?<\\/g>\\s*<\\/svg>`))
  if (!gMatch) throw new Error(`Missing <g id="ic-${name}"> in src/el/ic/${name}.svg`)
  const body = gMatch[0].replace(/<\/svg>\s*$/, '').trim()
  const animMatch = raw.match(/\/\*\s*@anim-start\s*\*\/([\s\S]*?)\/\*\s*@anim-end\s*\*\//)
  const css = animMatch ? animMatch[1].trim() : ''
  const defsMatch = raw.match(/<defs>([\s\S]*?)<\/defs>/)
  const defs = defsMatch ? defsMatch[1].trim() : ''
  return { name, body, css, defs }
}

export const loadElements = async (elDir) => {
  const icDir = join(elDir, 'ic')
  const [rotorRaw, wmRaw, bhRaw, chevRaw, ...iconRes] = await Promise.all([
    read(join(elDir, 'rotor.svg')),
    read(join(elDir, 'wordmark.svg')),
    read(join(elDir, 'blackhole.svg')),
    read(join(elDir, 'chevron.svg')),
    ...ICON_NAMES.map((name) => loadIcon(icDir, name))
  ])
  const bhGroup = mustMatch(
    bhRaw,
    /<g id="blackhole-el">([\s\S]*?)<\/g>\s*<\/svg>/,
    'blackhole-el'
  )
  const icons = {}
  const cssParts = []
  const defsParts = []
  for (const ic of iconRes) {
    icons[ic.name] = ic.body
    if (ic.css) cssParts.push(ic.css)
    if (ic.defs) defsParts.push(ic.defs)
  }
  const wordmarkDefs = mustMatch(
    wmRaw,
    /<g id="wm-paths">[\s\S]*?<\/g>/,
    'wordmark paths'
  )
  return {
    rotorDefs: mustMatch(
      rotorRaw,
      /<path id="p1"[\s\S]*?<circle id="hc"[^>]*\/>/,
      'rotor paths'
    ),
    rotorUse:
      '<use href="#p1"/><use href="#p2"/><use href="#p3"/><use href="#p4"/><use href="#hc"/>',
    wordmarkDefs,
    wordmarkPaths: wordmarkDefs
      .replace(/^<g id="wm-paths">/, '')
      .replace(/<\/g>$/, '')
      .trim(),
    blackholeInner: bhGroup
      .replace(/^<g id="blackhole-el">/, '')
      .replace(/<\/g>\s*<\/svg>$/, '')
      .trim(),
    chevronDefs: mustMatch(
      chevRaw,
      /<path id="ch1"[\s\S]*?<path id="ch2"[^>]*\/>/,
      'chevron paths'
    ),
    icons,
    iconDefs: defsParts.join('\n'),
    iconStyles: cssParts.join('\n')
  }
}
