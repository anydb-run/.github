import { layouts } from '../lib/layout.js'
import { clock } from '../../src/el/site.json'
import {
  capture,
  closed,
  entry,
  launch,
  send,
  arrival,
  eclipse,
  end,
  fall,
  vortex,
  finish,
  lens,
  still
} from '../../src/lib/time.js'

const file = {}
for (const { name, copy, file: path } of await layouts()) {
  for (const lang of Object.keys(copy)) file[lang + name] = await Bun.file(path(lang)).text()
}
const template = await Bun.file(new URL('./index.html', import.meta.url)).text()
const out = process.argv[2] || 'preview.html'
const shots = [
  [0.2, '原点与十字线'],
  [clock.start, '展开图纸'],
  [clock.frame, '分层组装'],
  [entry(0), '服务浮现'],
  [clock.draw, '压合'],
  [launch, '字标供电'],
  [send, '旋转接入'],
  [arrival(1), '逐个接力'],
  [closed, '环网闭合'],
  [vortex, '高速旋转'],
  [eclipse, '圆心变黑'],
  [lens - 2, '吸积盘展开'],
  [capture, '螺旋吸入'],
  [capture + fall - 1, '分组吸入'],
  [finish, '宣传语'],
  [still, '定格']
]
  .map(([t, title]) => `<button data-at="${Math.round(t * 1000)}">${title}</button>`)
  .join('\n')
await Bun.write(
  out,
  template
    .replace('END_MS', String(Math.round(end * 1000)))
    .replace('STILL_MS', String(Math.round(still * 1000)))
    .replace('<!--SHOTS-->', shots)
    .replace('/*DATA*/', () => JSON.stringify(file).replaceAll('<', '\\u003c'))
)
console.log(out)
