import wmRaw from '../el/wordmark.svg' with { type: 'text' }
import bhRaw from '../el/blackhole.svg' with { type: 'text' }
import chevRaw from '../el/chevron.svg' with { type: 'text' }

const mustMatch = (text, re, label) => {
  const match = text.match(re)
  if (!match) throw new Error('Missing ' + label)
  return match
}

const [, blackhole] = mustMatch(bhRaw, /<g id="blackhole-el">(.*)<\/g>\s*<\/svg>/s, 'blackhole-el')
const [, back, radius, front] = mustMatch(
  blackhole,
  /^(.*)<circle id="bh-core"[^>]* r="([\d.]+)"[^>]*\/>(.*)$/s,
  'black hole core'
)
const [, wordmarkDefs] = mustMatch(wmRaw, /<defs>(.*?)<\/defs>/s, 'wordmark')
export const elements = {
  blackholeDefs: mustMatch(bhRaw, /<defs>.*?<\/defs>/s, 'black hole gradients')[0],
  wordmarkDefs,
  blackhole: { back, radius: Number(radius), front },
  chevronDefs: mustMatch(chevRaw, /<path id="ch1".*?<path id="ch2"[^>]*\/>/s, 'chevron paths')[0]
}
