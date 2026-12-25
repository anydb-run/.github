export default {
  ver: 1,
  layout: {
    w: 640,
    h: 740,
    tIntro: 29.5,
    cx: 320,
    cy: 308,
    rx: 212,
    ry: 192,
    orbOutRx: 256,
    orbOutRy: 232,
    orbInRx: 136,
    orbInRy: 123,
    perspAmp: 0.06,
    linkStart: 178,
    linkEnd: 54,
    linkCtrlX: 112,
    linkCtrlY: -22,
    apexY: 282,
    apexDy: -102,
    rotorScale: 0.85,
    turbineScale: 0.895,
    bhBaseScale: 3.7,
    bhMid1Scale: 1.08,
    bhMid2Scale: 1.72,
    bhFinalScale: 2.4,
    wmY: 360,
    wmDy: 22,
    wmBaseScale: 2.85,
    wmFinalScale: 2.38,
    iconScale: 1.22,
    labelSizeZh: 20.5,
    labelSizeEn: 18,
    labelY1: 58,
    labelY2: [54, 76],
    ctaY: 668,
    ctaDy: -88,
    ctaH: 58,
    ctaFinalScale: 1.48,
    ctaFontSize: 22
  },
  copy: {
    zh: {
      cta: '点击试用',
      ctaWidth: 284,
      items: [
        { id: 'ic-s3', lines: ['对象存储'] },
        { id: 'ic-db', lines: ['关系数据库'] },
        { id: 'ic-fn', lines: ['无服务器', '函数运行时'] },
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
