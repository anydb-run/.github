import { icon } from '../icon/index.js'
import { paint, style } from '../icon/material.js'
import { surface, radiusAt } from './surface.js'
import { inspiral, limit } from './inspiral.js'
import { circuit } from './circuit.js'
import { cues } from './rotation.js'
import { arrival, capture, count, entry, fall, finish, launch, pct, stagger } from '../time.js'

// Put the rails and the service anchors on the same contracting plane.
// Compensate for some of the zoom so names remain readable until capture.
const samples = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.58, 0.65, 0.71, 0.76, 0.8, 0.84, 0.91, 1]
function scaleTrack(power) {
  const steps = new Set([...samples, ...cues.map((t) => (t - launch) / (capture - launch))])
  return [...steps]
    .sort((a, b) => a - b)
    .map((u) => {
      const r = radiusAt(launch + u * (capture - launch))
      return `${pct(u)}{transform:scale(${(r ** power).toFixed(4)})}`
    })
    .join('')
}

export function renderOrbit(layout, copy, label) {
  const { orbit, iconScale, labelSize, hole } = layout
  const [rx, ry, , slope, , orbitScale] = orbit
  const ratio = ry / rx
  const angle = [240, 300, 0, 60, 120, 180]
  if (copy.items.length !== count || count !== angle.length)
    throw Error('Each orbiting icon needs an angular position')
  // Share the angular clock even during infall. Stagger only the radius so
  // inner pairs cannot overtake their neighbors and obscure the labels.
  const shrink = (method) =>
    samples.map((u) => `${pct(u)}{transform:${method}(${inspiral(u).radius.toFixed(4)})}`).join('')
  // Once the capped angular rate is reached, the rest of the turn is linear.
  const resolution = 80
  const steps = Math.ceil(limit * resolution)
  const sweep = [...Array.from({ length: steps }, (_, i) => i / resolution), limit, 1]
    .map((u) => `${pct(u)}{transform:rotate(calc(var(--spin,1) * ${inspiral(u).extra.toFixed(2)}deg))}`)
    .join('')
  const plunge = `${finish - capture}s linear ${capture}s forwards`
  const trip = `${fall}s linear var(--start) forwards`
  const zoom = `${capture - launch}s linear ${launch}s both`
  const nodes = copy.items.map(({ lines }, i) => ({
    angle: angle[i],
    shift: Math.round(12 + ((lines.length - 1) * labelSize) / 2),
    sinkAt: +(capture + [1, 0, 2][i % 3] * stagger).toFixed(2)
  }))
  const plane = surface(layout, nodes)
  const power = circuit(layout, nodes, shrink)
  const css = `${style}
    ${power.css}
    ${plane.css}
    .clearance{animation:clearance 1.15s ease-in-out ${launch}s both}
    @keyframes clearance{from{transform:translateX(var(--shift))}to{transform:translateX(0)}}
    .contract{animation:contract ${zoom}}
    @keyframes contract{${scaleTrack(1)}}
    .focusIcon{animation:compensate ${zoom}}
    @keyframes compensate{${scaleTrack(-0.28)}}
    .slot{animation:sink ${trip}}
    .plunge,.unwind{animation:plunge ${plunge}}
    .unwind{--spin:-1}
    @keyframes sink{${shrink('scale')}0%,95%{opacity:1}100%{opacity:0;visibility:hidden}}
    @keyframes plunge{${sweep}}
    .art-shadow{animation:appear .7s ease-out var(--hit) both}
    .label{paint-order:stroke fill;stroke:white;stroke-width:125;stroke-linejoin:round}
    .label use{animation:write .48s ease-out calc(var(--entry) + .78s + var(--letter)) both}
    @keyframes write{
      0%{stroke-dashoffset:1px;opacity:0}
      3%{opacity:1}
      0%,60%{fill-opacity:0;stroke:#3777d7;stroke-width:35;stroke-dasharray:1 1.1}
      73%{stroke-dashoffset:0;stroke-dasharray:1 1.1}
      100%{stroke-dashoffset:0;stroke-dasharray:1 1.1;stroke:white;stroke-width:125;fill-opacity:1;opacity:1}
    }
    .plane{animation:plane 1.15s ease-in-out ${launch}s both}
    .level{animation:level 1.15s ease-in-out ${launch}s both}
    @keyframes plane{to{transform:scaleY(${slope})}}
    @keyframes level{to{transform:scale(${orbitScale},${(orbitScale / slope).toFixed(4)})}}
    @media (prefers-reduced-motion:reduce){.intro{display:none}}`
  const body = copy.items
    .map(({ id, lines }, i) => {
      if (!Object.hasOwn(icon, id)) throw Error('Missing model ' + id)
      const { angle: a, shift, sinkAt } = nodes[i]
      const letters = lines.reduce((sum, _, j) => sum + copy.line[id + j].shape.length, 0)
      let written = 0
      const text = lines
        .map((_, j) =>
          label(
            id + j,
            Math.round(53 * iconScale) + j * (labelSize + 3),
            0,
            () => +((written++ * 0.5) / letters).toFixed(3)
          )
        )
        .join('')
      // Keep all four diagonal services clear of the drawing until ignition.
      const shiftX = [-1, 1, 0, 1, -1, 0][i] * layout.spread
      return `<g transform="rotate(${a})" style="--entry:${entry(i)}s;--hit:${arrival(i)}s;--start:${sinkAt}s">
      <g class="reach${i}"><g class="slot">
        <g transform="translate(${rx} 0) rotate(${-a})">
          <g class="unwind"><g class="counter"><g transform="scale(1 ${(1 / ratio).toFixed(5)})"><g class="level">
            <g class="unbank"><g class="undisk"><g class="read${i}"><g class="focusIcon"><g class="clearance" style="--shift:${shiftX}px"><g transform="translate(0 ${-shift})">
              <g class="art">
                <circle class="pickup" r="43" fill="url(#light)" stroke="#20bdff" stroke-width="1.6"/>
                <ellipse class="art-shadow" cy="${Math.round(32 * iconScale)}" rx="35" ry="8" fill="url(#blue)" opacity=".24"/>
                <g transform="scale(${iconScale})">${icon[id]}</g>
              </g>
              <g class="label" fill="#103d9f">${text}</g>
            </g></g></g></g></g></g>
          </g></g></g></g></g>
        </g>
      </g>
    </g>`
    })
    .join('')
  const horizon = hole[0] * 4.5
  const project = (
    content
  ) => `<g class="intro"><g class="disk"><g class="bank"><g class="plane"><g transform="scale(1 ${ratio.toFixed(5)})"><g class="contract">
    ${content}
  </g></g></g></g></g></g>`
  return {
    css,
    defs: `${paint}
    <clipPath id="horizon"><path clip-rule="evenodd" d="M-600-300H600V300H-600Z M-${horizon} 0a${horizon} ${horizon} 0 1 0 ${2 * horizon} 0a${horizon} ${horizon} 0 1 0 -${2 * horizon} 0Z"/></clipPath>
    ${plane.defs}
    ${power.defs}`,
    spark: power.spark,
    tracks: power.stem + project(`${plane.body}<g class="revolve"><g class="plunge">${power.lines}</g></g>`),
    body: `<g clip-path="url(#horizon)">${project(`<g class="revolve"><g class="plunge">${body}</g></g>`)}</g>`
  }
}
