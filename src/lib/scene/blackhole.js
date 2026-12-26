import { eclipse, lens, finish, lockup, pct, closing, slow, stagger } from './time.js'

// The dash offset must be an exact multiple of its period at the loop seam.
function flow() {
  return [
    [1.1, '6.6 3.8 3.2 2.2'], [1.49, '7.8 4.5 3.7 2.6'],
    [1.9, '9 5.1 4.3 3'], [2.4, '10.3 5.9 4.9 3.4'],
    [3.04, '11.9 6.8 5.7 4'], [3.79, '13.6 7.8 6.5 4.5'],
    [1.19, '11.8 10.9'], [1.8, '12.4 11.4']
  ].map(([duration, dash], i) => {
    const period = dash.split(' ').reduce((sum, n) => sum + Number(n), 0)
    const name = i < 6 ? 'pf' + i : 'sf' + (i - 6)
    return `.${name}{stroke-dasharray:${dash};animation:${name} ${slow(duration)}s linear infinite}
      @keyframes ${name}{to{stroke-dashoffset:-${(period * (i < 6 ? 3 : 2)).toFixed(1)}}}`
  }).join('\n')
}

export function blackhole(el, { w, rotorScale, orbit, hole: [initial, final] }, hub) {
  const { back, radius, front } = el.blackhole
  // Keep the very same hub between the rear and front arcs. Cancel the
  // disk scale during assembly, then land exactly on the photon ring.
  const base = radius / 18
  const from = rotorScale / (initial * base)
  return {
    css: `${flow()}
      .hole{transform:scale(${final});animation:grow ${closing} both}
      ${lockup('grow', `transform:scale(${initial})`, `transform:scale(${final})`, 3)}
      .hub-size{animation:horizon ${lens - eclipse}s ease-in-out ${eclipse}s both}
      @keyframes horizon{from{transform:scale(${from})}to{transform:scale(${1 / orbit[5]})}}
      .stream{animation:stream 18s linear infinite}
      @keyframes stream{to{stroke-dashoffset:-100}}
      .disk{transform:rotate(-16deg);animation:tilt 15s ease-in-out infinite}
      @keyframes tilt{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(-18deg)}}
      .flash{opacity:0;animation:flash ${stagger}s ease-out ${finish - 2 * stagger - .45}s 3}
      @keyframes flash{0%,100%{opacity:0}${pct(.45 / stagger)}{opacity:.52}}
      .glint{animation:spin 7s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}`,
    body: `<g class="hole"><g class="r-birth"><g class="unfold">
      <g class="disk">
        <ellipse rx="27" ry="13" fill="url(#blue)" opacity=".42"/>
        <ellipse class="flash" rx="36" ry="14" fill="url(#light)"/>
        <g stroke-linecap="round">
          <ellipse class="stream" rx="24" ry="5.6" pathLength="100" stroke="#3c92ed" stroke-width=".11" stroke-dasharray=".2 2.2 6 5 1 5.6" opacity=".64"/>
          <ellipse rx="27" ry="6.4" stroke="#74b4ff" stroke-width=".08" opacity=".52"/>
          <ellipse class="stream" rx="29" ry="7.2" pathLength="100" stroke="#5ca6f8" stroke-width=".12" stroke-dasharray=".1 1.9" opacity=".56"/>
        </g>
        ${back}
      </g></g></g>
      <g transform="scale(${base})"><g class="hub-size"><g class="framing">${hub}</g></g></g>
      <g class="r-birth"><g class="unfold"><g class="disk">
        ${front}
        <circle class="glint" r="6.6" stroke="#edffff" stroke-width=".36" stroke-linecap="round" stroke-dasharray="6 36" filter="url(#bh-glow)"/>
        <g fill="url(#light)">
          <ellipse cx="-12.5" cy="2.5" rx="7" ry="4" opacity=".85"/>
          <ellipse cx="-12.5" cy="2.5" rx="11" ry=".32"/>
          <ellipse cx="15" cy="-1" rx="8" ry="6" opacity=".32"/>
        </g>
      </g></g></g>
      </g>
      <g class="flash"><ellipse rx="${w / 2}" ry="10" fill="url(#light)"/></g>`
  }
}
