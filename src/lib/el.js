import { join } from 'node:path'
import read from '@1-/read'

const mustMatch = (text, re, label) => {
  const match = text.match(re)
  if (!match) throw new Error('Missing ' + label)
  return match
}

export const loadElements = async (elDir) => {
  const [wmRaw, bhRaw, rotorRaw, chevRaw] = await Promise.all([
    read(join(elDir, 'wordmark.svg')),
    read(join(elDir, 'blackhole.svg')),
    read(join(elDir, 'rotor.svg')),
    read(join(elDir, 'chevron.svg'))
  ])
  const [, blackhole] = mustMatch(bhRaw, /<g id="blackhole-el">(.*)<\/g>\s*<\/svg>/s, 'blackhole-el')
  const [, back, radius, front] = mustMatch(blackhole,
    /^(.*)<circle id="bh-core"[^>]* r="([\d.]+)"[^>]*\/>(.*)$/s, 'black hole core')
  const [, wordmarkDefs] = mustMatch(wmRaw, /<defs>(.*?)<\/defs>/s, 'wordmark')
  return {
    blackholeDefs: mustMatch(bhRaw, /<defs>.*?<\/defs>/s, 'black hole gradients')[0],
    rotorDefs: mustMatch(rotorRaw, /<path id="p1".*?<path id="p4"[^>]*\/>/s, 'rotor paths')[0],
    wordmarkDefs,
    blackhole: { back, radius: Number(radius), front },
    chevronDefs: mustMatch(
      chevRaw,
      /<path id="ch1".*?<path id="ch2"[^>]*\/>/s,
      'chevron paths'
    )[0]
  }
}
