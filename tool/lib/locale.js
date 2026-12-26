import { readFile } from 'node:fs/promises'
import { CODE } from '@i18n.site/lang/CODE.js'
import load from '@i18n.site/nt/load.js'

const services = ['s3', 'db', 'fn', 'dns', 'mail', 'more']
const keys = ['caption', 'cta', ...services]

export function parseCopy(lang, raw) {
  const values = load(raw)
  for (const key of keys) {
    if (typeof values?.[key] !== 'string' || !values[key].trim()) throw Error(lang + ': missing ' + key)
  }
  if (Object.keys(values).length !== keys.length) throw Error(lang + ': unexpected translation keys')
  const items = services.map((id) => ({ id, text: values[id].trim() }))
  return { lang, caption: values.caption.trim(), cta: values.cta.trim(), items }
}

export async function locales(languages = CODE) {
  return Promise.all(
    [...new Set(languages)].map(async (lang) => {
      if (!CODE.includes(lang)) throw Error('Unknown language ' + lang)
      const file = new URL('../../i18n/' + lang + '/anydb.nt', import.meta.url)
      return parseCopy(lang, await readFile(file, 'utf8'))
    })
  )
}
