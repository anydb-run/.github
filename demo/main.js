import './style.css'
import wideZh from '@slides/wide/zh.svg'
import wideEn from '@slides/wide/en.svg'
import mobileZh from '@slides/mobile/zh.svg'
import mobileEn from '@slides/mobile/en.svg'
import {
  capture,
  clock,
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
} from '../src/lib/time.js'

const shots = [
  [0, '原点与字标'],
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
const files = { wide: { zh: wideZh, en: wideEn }, mobile: { zh: mobileZh, en: mobileEn } }

// Decode the embedded images once so switching slides never races the playhead.
async function unpack(group) {
  for (const [lang, url] of Object.entries(group)) {
    const bytes = Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const svg = await new Response(stream).text()
    group[lang] = svg.replaceAll('@media (prefers-reduced-motion:reduce)', '@media print')
  }
}

const main = document.querySelector('main')
const article = document.querySelector('article')
const slider = document.querySelector('input')
const play = document.querySelector('#play')
const output = document.querySelector('output')
const speed = document.querySelector('select')
const switches = document.querySelectorAll('nav button')
const duration = Math.round(end * 1000)
slider.max = duration

let lang = 'zh'
let mode = innerWidth < 900 ? 'mobile' : 'wide'
let animations = []
let time = 0
let last = 0
let frame = null
let active
const chapters = []

function paint() {
  for (const animation of animations) animation.currentTime = time
  const current = chapters.findLast(({ at }) => at <= time).button
  if (current !== active) {
    active?.removeAttribute('aria-current')
    current.setAttribute('aria-current', 'step')
    active = current
  }
  slider.value = time
  output.textContent = (time / 1000).toFixed(2) + ' / ' + end.toFixed(2) + ' s'
}

function tick(now) {
  time = Math.min(duration, time + Math.max(0, now - last) * Number(speed.value))
  last = now
  paint()
  if (time < duration) frame = requestAnimationFrame(tick)
  else {
    frame = null
    play.textContent = '播放'
  }
}

function seek(ms, running) {
  cancelAnimationFrame(frame)
  time = ms
  last = performance.now()
  frame = running ? requestAnimationFrame(tick) : null
  play.textContent = running ? '暂停' : '播放'
  paint()
}

function show() {
  main.className = mode
  for (const button of switches) {
    button.setAttribute('aria-pressed', button.dataset.lang === lang || button.dataset.mode === mode)
  }
  // Respect reduced motion on load but allow explicit playback and scrubbing.
  article.innerHTML = files[mode][lang]
  animations = article.getAnimations({ subtree: true })
  for (const animation of animations) animation.pause()
  paint()
}

try {
  await Promise.all(Object.values(files).map(unpack))
} catch (error) {
  article.textContent = '无法解压演示动画，请使用支持 DecompressionStream 的浏览器打开。'
  throw error
}

for (const button of switches) {
  button.onclick = () => {
    lang = button.dataset.lang ?? lang
    mode = button.dataset.mode ?? mode
    show()
  }
}
for (const [at, title] of shots) {
  const button = document.createElement('button')
  button.textContent = title
  const ms = Math.round(at * 1000)
  button.dataset.at = ms
  chapters.push({ at: ms, button })
  button.onclick = () => seek(ms, at !== still)
  document.querySelector('.shots').append(button)
}
slider.oninput = () => seek(slider.valueAsNumber, false)
play.onclick = () => seek(time >= duration ? 0 : time, frame === null)
document.querySelector('#reset').onclick = () => seek(0, true)
show()
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
seek(reduced ? Math.round(still * 1000) : 0, !reduced)
