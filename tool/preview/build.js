import { join } from 'node:path'
import { capture, closed, feed, send, arrival, eclipse, end, fall, full, finish, lens, still } from '../../src/lib/scene/time.js'
import mobile from '../../src/ppt/mobile/conf.js'
import wide from '../../src/ppt/wide/conf.js'

const file = {}
for (const [layout, { ver, copy }] of Object.entries({ mobile, wide })) {
  for (const lang of Object.keys(copy)) {
    const path = join(import.meta.dirname, '../../out/ppt', layout, String(ver), lang + '.svg')
    file[lang + layout] = await Bun.file(path).text()
  }
}
const template = await Bun.file(join(import.meta.dirname, 'index.html')).text()
const out = process.argv[2] || 'preview.html'
const shots = [
  [.65, '绘制骨架'], [1.65, '中心注色'], [feed, '字标供电'], [send, '旋转接入'],
  [arrival(1), '逐个接力'], [closed, '环网闭合'], [full - 1, '高速旋转'],
  [eclipse, '圆心变黑'], [lens - 2, '吸积盘展开'],
  [capture, '螺旋吸入'], [capture + fall - 1, '分组吸入'], [finish, '宣传语'], [still, '定格']
].map(([t, title]) => `<button data-at="${Math.round(t * 1000)}">${title}</button>`).join('\n')
await Bun.write(out, template.replace('END_MS', String(Math.round(end * 1000)))
  .replace('STILL_MS', String(Math.round(still * 1000)))
  .replace('<!--SHOTS-->', shots)
  .replace('/*DATA*/', () => JSON.stringify(file).replaceAll('<', '\\u003c')))
console.log(out)
