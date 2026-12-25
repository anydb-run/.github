import { renderPpt } from '../lib/ppt.js'

const COPY = {
  zh: {
    cta: '点击试用',
    ctaWidth: 284,
    items: [
      { id: 'ic-s3', lines: ['对象存储'] },
      { id: 'ic-db', lines: ['关系数据库'] },
      { id: 'ic-fn', lines: ['无服务器函数运行时'] },
      { id: 'ic-dns', lines: ['域名服务'] },
      { id: 'ic-mail', lines: ['电子邮件'] },
      { id: 'ic-more', lines: ['更多 …'] }
    ]
  },
  en: {
    cta: 'Try Now',
    ctaWidth: 272,
    items: [
      { id: 'ic-s3', lines: ['Object', 'Storage'] },
      { id: 'ic-db', lines: ['Relational', 'Database'] },
      { id: 'ic-fn', lines: ['Serverless', 'Function Runtime'] },
      { id: 'ic-dns', lines: ['DNS'] },
      { id: 'ic-mail', lines: ['Email'] },
      { id: 'ic-more', lines: ['And More …'] }
    ]
  }
}

export default (lang, el) => {
  const t = COPY[lang]
  if (!t) throw new Error('Unsupported lang: ' + lang)
  return renderPpt(lang, t, el)
}
