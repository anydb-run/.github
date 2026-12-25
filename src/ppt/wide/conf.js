export default {
  ver: 12,
  layout: {
    w: 1600,
    h: 780,
    tIntro: 29.5,
    cx: 800,
    cy: 315,
    rx: 545,
    ry: 215,
    orbOutRx: 630,
    orbOutRy: 248,
    orbInRx: 345,
    orbInRy: 136,
    perspAmp: 0.1,
    linkStart: 516,
    linkEnd: 66,
    linkCtrlX: 290,
    linkCtrlY: -42,
    apexY: 286,
    apexDy: -104,
    rotorScale: 0.95,
    turbineScale: 1,
    bhBaseScale: 3.7,
    bhMid1Scale: 1.06,
    bhMid2Scale: 1.56,
    bhFinalScale: 2.12,
    wmY: 376,
    wmDy: 6,
    wmBaseScale: 3.45,
    wmFinalScale: 1.98,
    iconScale: 1.65,
    labelSizeZh: 22.5,
    labelSizeEn: 20.5,
    labelY1: 68,
    labelY2: [62, 86],
    ctaY: 708,
    ctaDy: -106,
    ctaH: 58,
    ctaFinalScale: 1.65,
    ctaFontSize: 22
  },
  copy: {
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
}
