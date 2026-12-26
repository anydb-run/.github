import { eclipse, lens, finish, lockup, pct, closing, stagger } from '../time.js'
import { roll } from '../../el/site.json'

// Each orbit is one hundred path units. Whole laps keep the highlights
// continuous at loop boundaries, with the inner streams overtaking the rim.
function flow() {
  return ['sf0', 'sf1', ...Array.from({ length: 8 }, (_, i) => 'pf' + i)]
    .map((name, i) => {
      const speed = 1 + 0.09 * i + 0.019 * i * i
      const dash = [13 + i, 6, 21 - i, 18, 29, 13]
      return `.${name}{stroke-dasharray:${dash.join(' ')};stroke-dashoffset:${i * 31};animation:stream ${speed.toFixed(2)}s linear infinite;--lap:${i * 31 - 100}px}`
    })
    .join('\n')
}

export function blackhole(el, { w, rotorScale, orbit, hole: [initial, final] }, hub) {
  const { back, radius, front } = el.blackhole
  const base = radius / 18
  const from = rotorScale / (initial * base)
  const span = lens - eclipse
  // The last sampled roll travels at 10 degrees/s. Integrate a linear
  // deceleration for one second before the slower idle oscillation.
  const coast = 1
  const disk = (body) => `<g class="disk-roll"><g class="disk">${body}</g></g>`
  return {
    css: `${flow()}
      .hole{transform:scale(${final});animation:grow ${closing} both}
      ${lockup('grow', `transform:scale(${initial})`, `transform:scale(${final})`, 3)}
      .hub-size{animation:horizon ${span}s ease-in-out ${eclipse}s both}
      @keyframes horizon{0%{transform:scale(${from})}55%,100%{transform:scale(${1 / orbit[5]})}}
      @keyframes stream{to{stroke-dashoffset:var(--lap)}}
      .disk-roll{transform:rotate(${roll}deg)}
      .undisk{--coast:-5deg;--idle:1deg}
      .disk,.undisk{animation:coast ${coast}s cubic-bezier(.333,.667,.667,1) ${lens}s forwards,tilt 17s ease-in-out ${lens + coast}s infinite}
      @keyframes coast{from{transform:rotate(0)}to{transform:rotate(var(--coast,5deg))}}
      @keyframes tilt{0%,100%{transform:rotate(var(--coast,5deg))}50%{transform:rotate(var(--idle,-1deg))}}
      .flash{opacity:0;animation:flash ${stagger}s ease-out ${finish - 2 * stagger - 0.45}s 3}
      @keyframes flash{0%,100%{opacity:0}${pct(0.45 / stagger)}{opacity:.52}}`,
    body: `<g class="hole">
      <g class="photon">${disk(back)}</g>
      <g transform="scale(${base})"><g class="hub-size"><g class="framing">${hub}</g></g></g>
      ${disk(`${front}
        <ellipse class="flash" rx="34" ry="10" fill="url(#light)"/>`)}
    </g>
    <g class="flash"><ellipse rx="${w / 2}" ry="10" fill="url(#light)"/></g>`
  }
}
