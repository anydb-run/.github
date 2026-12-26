import { icon } from '../../../tool/project/icon.js'
import { paint, style } from '../../el/model/material.js'
import { inspiral } from './inspiral.js'
import { circuit } from './circuit.js'
import { cues, rateAt } from './rotation.js'
import { arrival, capture, count, fall, finish, launch, pct, stagger, turn } from './time.js'

// Put the rails and the service anchors on the same contracting plane.
// Compensate for some of the zoom so names remain readable until capture.
const samples = [0,.1,.2,.3,.4,.5,.58,.65,.71,.76,.8,.84,.91,1]
export function radiusAt(t) {
  return 1 - .28 * rateAt(t) / (360 / turn)
}
function scaleTrack(power) {
  const steps = new Set([...samples, ...cues.map(t => (t - launch) / (capture - launch))])
  return [...steps].sort((a,b) => a-b).map(u => {
    const r = radiusAt(launch + u * (capture - launch))
    return `${pct(u)}{transform:scale(${(r ** power).toFixed(4)})}`
  }).join('')
}

export function renderOrbit(layout, copy, label) {
  const { orbit, iconScale, labelSize, hole } = layout
  const [rx, ry, , slope, , orbitScale] = orbit
  const ratio = ry / rx
  const angle = [240,300,0,60,120,180]
  if (copy.items.length !== count || count !== angle.length) throw Error('Each orbiting icon needs an angular position')
  // Share the angular clock even during infall. Stagger only the radius so
  // inner pairs cannot overtake their neighbors and obscure the labels.
  const shrink = method => samples.map(u =>
    `${pct(u)}{transform:${method}(${inspiral(u).radius.toFixed(4)})}`
  ).join('')
  const sweep = sign => samples.map(u =>
    `${pct(u)}{transform:rotate(${(sign * inspiral(u).extra).toFixed(2)}deg)}`
  ).join('')
  const plunge = `${finish - capture}s linear ${capture}s forwards`
  const trip = `${fall}s linear var(--start) forwards`
  const zoom = `${capture - launch}s linear ${launch}s both`
  const nodes = copy.items.map(({ lines }, i) => ({
    angle: angle[i],
    shift: Math.round(14 + (lines.length - 1) * labelSize / 2),
    sinkAt: +(capture + [1,0,2][i%3] * stagger).toFixed(2)
  }))
  const power = circuit(layout, nodes, shrink)
  const css = `${style}
    ${power.css}
    .contract{animation:contract ${zoom}}
    @keyframes contract{${scaleTrack(1)}}
    .focusIcon{animation:compensate ${zoom}}
    @keyframes compensate{${scaleTrack(-.28)}}
    .slot{animation:sink ${trip}}
    .plunge{animation:plunge ${plunge}}
    .unwind{animation:unwind ${plunge}}
    @keyframes sink{${shrink('scale')}0%,95%{opacity:1}100%{opacity:0;visibility:hidden}}
    @keyframes plunge{${sweep(1)}}
    @keyframes unwind{${sweep(-1)}}
    .art{animation:arrive .6s ease-out var(--entry) both}
    @keyframes arrive{from{transform:translateY(6px) scale(.86);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
    .label{paint-order:stroke fill;stroke:white;stroke-width:135;stroke-linejoin:round;animation:show .66s ease-out var(--entry) both}
    @keyframes show{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
    .plane{animation:plane 1.15s ease-in-out ${launch}s both}
    .level{animation:level 1.15s ease-in-out ${launch}s both}
    @keyframes plane{to{transform:scaleY(${slope})}}
    @keyframes level{to{transform:scale(${orbitScale},${(orbitScale / slope).toFixed(4)})}}
    @media (prefers-reduced-motion:reduce){.intro{display:none}}`
  const body = copy.items.map(({ id, lines }, i) => {
    if (!Object.hasOwn(icon, id)) throw Error('Missing model ' + id)
    const { angle: a, shift, sinkAt } = nodes[i]
    const text = lines.map((_, j) =>
      label(id + j, Math.round(48 * iconScale) + j * (labelSize + 3))
    ).join('')
    return `<g transform="rotate(${a})" style="--entry:${(.06 + i*.025).toFixed(2)}s;--hit:${arrival(i)}s;--start:${sinkAt}s">
      <g class="slot">
        <g transform="translate(${rx} 0) rotate(${-a})">
          <g class="unwind"><g class="counter"><g transform="scale(1 ${(1/ratio).toFixed(5)})"><g class="level">
            <g class="focusIcon"><g transform="translate(0 ${-shift})">
              <g class="art">
                <circle class="pickup" r="43" fill="url(#light)" stroke="#20bdff" stroke-width="1.6"/>
                <ellipse cy="32" rx="44" ry="10" fill="url(#blue)" opacity=".24"/>
                <g transform="scale(${iconScale})">${icon[id]}</g>
              </g>
              <g class="label" fill="#103d9f">${text}</g>
            </g></g>
          </g></g></g></g>
        </g>
      </g>
    </g>`
  }).join('')
  const horizon = hole[0] * 4.5
  const project = content => `<g class="intro"><g class="plane"><g transform="scale(1 ${ratio.toFixed(5)})"><g class="contract">
    ${content}
  </g></g></g></g>`
  return { css, defs: `${paint}
    <clipPath id="horizon"><path clip-rule="evenodd" d="M-600-300H600V300H-600Z M-${horizon} 0a${horizon} ${horizon} 0 1 0 ${2*horizon} 0a${horizon} ${horizon} 0 1 0 -${2*horizon} 0Z"/></clipPath>
    ${power.defs}`,
    spark: power.spark,
    tracks: power.stem + project(`<g class="revolve"><g class="plunge">${power.lines}</g></g>`),
    body: `<g clip-path="url(#horizon)">${project(`<g class="revolve"><g class="plunge">${body}</g></g>`)}</g>` }
}
